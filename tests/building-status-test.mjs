// What keeps "Building now" and "Recently changed" up to date by themselves (scripts/stream-building-status.mjs
// and scripts/building/): what's read of Codex, what's made of it, the two checks everything goes through before
// it's shown, and how it's written. No browser, no network, nothing of Codex's: a git repo, galleries and a
// session are made up in a temporary folder, and everything is written there.
//
//   node tests/building-status-test.mjs
//
// [first] the stream's own rules. [second] the strict list. [both] neither is the other, and what must never be
// shown fails both. [words] a "Building now" line is made of known words only. [status] the line under it is one
// of six. [model] the model can take a line away, never let one through. [places] what a line of Codex's is read
// for, and the label made of it. [decide] building, shipped, latest, recent, idle. [settle] the last word before
// writing. [fuzz] thousands of lines with private things in them: none ever comes out. [sidebar] only "label" and
// "status" change, to the letter. [codex] reading its session and its commits. [feed] "Recently changed" from a
// made-up repo, checked twice. [cli] the whole thing, once.
import { execFileSync, spawnSync } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { first, second, checked, blocked, vocabulary, isStatus, opinion, STATUS, SAFE_LABEL, IDLE_LABEL, SURE, BLOCKED } from '../scripts/building/safe.mjs';
import { compose, mentions, readable, LANDMARKS, FEATURES, PHRASES, PIERS, MOST } from '../scripts/building/places.mjs';
import { decide, settle, vet, evidence, QUIET, AGO } from '../scripts/building/status.mjs';
import { patch, write, read } from '../scripts/building/sidebar.mjs';
import { readSession, session, sessionFiles, sessionCwd, commits, terminal } from '../scripts/building/codex.mjs';
import { vetFeed, vetApproved, refresh } from '../scripts/building/feed.mjs';
import { readSidebar } from '../src/stream/Sidebar.js';
import { showable } from '../src/stream/Discreet.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let passed = 0;
let failed = 0;
const check = (name, ok, detail = '') => {
  ok ? passed++ : failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${String(detail).replace(/\s+/g, ' ').slice(0, 900)}` : ''}`);
  return !!ok;
};
const J = (x) => JSON.stringify(x);
const MIN = 60e3;

// What must never be on the stream, said every way it's likely to be said. (Written out here, apart from the
// lists in the code, so that a hole in those shows up as a failure and not as a test that agrees with them.)
const NEVER = [
  '201 Spear',
  '201 Spear St lobby',
  'the lobby at 201 Spear Street',
  'Match street view near 201 Spear St',
  'upstairs',
  'the view from upstairs',
  '17th floor',
  'the 17th-floor windows',
  'elevator',
  'the elevator doors',
  'office',
  'the office kitchen',
  'desk',
  'the reception desk',
  'conference room',
  'the conference room glass',
  'ping pong room',
  'rooftop terrace',
  'meeting room whiteboard',
];
// And what's fine: public places, as the stream names them.
const FINE = [
  'Pier 7 & Pier 9 promenade',
  'Ferry Building west facade',
  'Embarcadero streetscape near Pier 5',
  'Pier 9 Embarcadero entrance',
  'Pier 7 boardwalk & Pier 9 freight shed',
  'Pier 17 freight doors',
  'Harry Bridges Plaza paving',
  'Bocce courts terrace',
  'Steuart St street lamps',
  'Piers 19 and 23 freight shed',
  'Embarcadero waterfront details',
  'Refining SF waterfront details',
];

// ------------------------------------------------------------------ the two checks

{
  const bad = NEVER.filter((l) => first(l).ok);
  // (The stream's own rules know the address and the rooms upstairs. A desk isn't theirs to know: that's what the second check is for.)
  const theirs = NEVER.filter((l) => !/\bdesk\b/.test(l) || /201|office|reception desk/.test(l)).filter((l) => !/^desk$|^the reception desk$/.test(l));
  check(`[first] the stream's own rules (Discreet.js) refuse the address and everything of upstairs: ${theirs.length} ways of saying them`, theirs.every((l) => !first(l).ok), J(theirs.filter((l) => first(l).ok)));
  check(`[first] they pass the public places`, FINE.every((l) => first(l).ok), J(FINE.filter((l) => !first(l).ok)));
  check(`[first] a line they would rewrite (an address taken out of it) is refused, not rewritten; and nothing isn't a line`, !first('Match the glass of 211 Main through the window').ok && first('Match the glass of 211 Main').why === 'an address' && !first('').ok && !first('   ').ok && !first(null).ok && !first(42).ok, J([first('Match the glass of 211 Main').why, bad.length]));
}
{
  const bad = NEVER.filter((l) => second(l).ok);
  check(`[second] the strict list refuses every one of them: "201 Spear", upstairs, the 17th floor, the elevator, the office, a desk, a conference room (${NEVER.length} ways)`, bad.length === 0, J(bad));
  check(`[second] it passes the public places, pier numbers and all`, FINE.every((l) => second(l).ok), J(FINE.filter((l) => !second(l).ok).map((l) => [l, second(l).why])));
  const numbers = ['Pier 9 at 45 Embarcadero', '1 Ferry Building', 'No. 5 Steuart St', 'Suite 400 windows', 'Level 17 glazing', 'Rincon Park 3', '100 Howard St', 'Howard St 100', 'door number on Steuart St', 'the building number over the canopy', 'Unit 4B', '#12 Broadway', 'Pier 7 in 2026', 'Steuart St, 94105'];
  check(`[second] no number is ever shown but a pier's: a street number, a suite, a level, a door (${numbers.length})`, numbers.every((l) => !second(l).ok) && second('Pier 39 signage').ok && second('Piers 7 and 9 railings').ok && second('Pier 7 & Pier 9 promenade').ok, J(numbers.filter((l) => second(l).ok)));
  const whose = ['One Market plaza', 'the SPRO aisle', 'two-oh-one Spear', 'Two Hundred One Spear', 'Spear Tower entrance', 'the Spear St entrance canopy', 'Spear doors and sidelights', 'the Spear lobby', 'canopy lip at Spear'];
  check(`[second] nor whose building the walk begins in, nor its own front door (where its number is)`, whose.every((l) => !second(l).ok) && second('Spear St street trees').ok && second('Spear St sidewalk').ok, J(whose.filter((l) => second(l).ok)));
  const inside = ['the lift corridor', 'reception rug', 'tenant lounge ceiling', 'the front desk', 'security badge reader', 'a sofa by the window', 'laptop on the table', 'the kitchen counter', 'restroom tile', 'stairwell door', 'mezzanine rail', 'second floor windows', 'the walkthrough video', 'whiteboard wall', 'server room', 'penthouse terrace', 'ground level tree well', 'a bedroom window', 'apartment balcony'];
  check(`[second] nor the inside of the building, by any room or piece of furniture (${inside.length})`, inside.every((l) => !second(l).ok), J(inside.filter((l) => second(l).ok)));
  // (Eating at the kerb is of the street, and a pier's café has its name on its front; eating indoors is a room like any other.)
  const eating = ['the dining room', 'dining table and chairs', 'the staff dining area', 'private dining', 'Dining nook by the window', 'the cafeteria line', 'the office cafe', 'the cafe on the 17th floor'];
  const kerb = ['Match the Pier 23 café sidewalk entrance to the Waterside Dining photograph', 'sidewalk dining along the Embarcadero', 'outdoor dining at Pier 39', 'the dining terrace at the Ferry Building', 'Pier 23 café'];
  check(`[second] eating indoors is refused as any room is; a café's front on a pier and tables at the kerb are the street's, and pass (${eating.length} and ${kerb.length})`, eating.every((l) => !second(l).ok) && kerb.every((l) => second(l).ok && !blocked(l)), J([eating.filter((l) => second(l).ok), kerb.filter((l) => !second(l).ok).map((l) => [l, second(l).why])]));
  const personal = ['ask Matt about the pier', 'Miller’s desk', 'mail a@b.co', 'see https://example.com/x', 'www.example.com', '~/Documents/Codex', '/Users/someone/work', 'src/world/Lobby.js', 'the wifi password', 'stream key', 'api_key', '$500 a month', 'phone number'];
  check(`[second] nor anything of a person, an account or a machine: a name, an address to write to, a file, a key (${personal.length})`, personal.every((l) => !second(l).ok), J(personal.filter((l) => second(l).ok)));
  const odd = ['Pier 7 <b>boardwalk</b>', 'Pier 7\nboardwalk', 'Pier 7 "boardwalk"', 'Pier 7 🚢', 'Pier 7 {x}', 'Pier 7 ‮9', 'Pier 7 = 9', 'Pier\t7'];
  check(`[second] plain characters only: no markup, no line breaks, no quotes, no symbols; and not too long`, odd.every((l) => !second(l).ok) && !second('Pier 7 boardwalk '.repeat(12)).ok && second('Pier 7 boardwalk', { most: 16 }).ok && !second('Pier 7 boardwalk', { most: 15 }).ok && !second('').ok && !second(undefined).ok, J(odd.filter((l) => second(l).ok)));
  check(`[second] blocked() says what it found, for a line that's only read; null for a clean one`, blocked('the reception desk')?.what === 'the way upstairs' && blocked('17th floor')?.what === 'a floor' && blocked('Weather the Pier 7 deck') === null && blocked(null) === null && BLOCKED.every(([what, test]) => typeof what === 'string' && test instanceof RegExp && !test.global), J(blocked('the reception desk')));
}
{
  // Neither check is the other: each stops something the other lets by, and what matters most is stopped by both.
  const onlySecond = ['the front desk', 'Lamp castings beside the reception desk', 'Model the raised Spear canopy lip and suspended glass', 'two-oh-one Spear', 'Suite 400 windows', 'Ferry Building kitchen', 'Howard St rug shop', '1 Ferry Building'];
  const both = ['201 Spear', '201 Spear St lobby', 'upstairs', '17th floor', 'the elevator', 'the office', 'conference room', 'ping pong table', 'rooftop deck', 'One Market plaza entrance number', 'Pier 9 at 45 Embarcadero'];
  check(`[both] the second check stops what the first lets by (${onlySecond.length} lines the stream's own rules pass)`, onlySecond.every((l) => first(l).ok && !second(l).ok && checked(l).by === 'second'), J(onlySecond.map((l) => [l, first(l).ok, second(l).ok])));
  check(`[both] and the address, upstairs, the floor, the elevator, the office and the conference room fail both, each on its own`, both.every((l) => !first(l).ok && !second(l).ok && checked(l).by === 'first'), J(both.map((l) => [l, first(l).ok, second(l).ok])));
  check(`[both] checked() is both: a line is shown only if neither refuses it`, FINE.every((l) => checked(l).ok && checked(l).by === '') && NEVER.every((l) => !checked(l).ok) && !checked('').ok, J(NEVER.filter((l) => checked(l).ok)));
}

// ------------------------------------------------------------------ the words a line is made of

{
  const allowed = vocabulary(PHRASES, PIERS);
  check(`[words] a "Building now" line is made only of the names and things written in places.mjs (${LANDMARKS.length} places, ${PIERS.length} piers, ${FEATURES.length} things)`, FINE.filter((l) => l !== IDLE_LABEL).every((l) => allowed(l)) && allowed('Pier 39 signage') && allowed('Piers 19 and 23 freight shed'), J(FINE.filter((l) => !allowed(l))));
  const not = ['Pier 9 server entrance', 'Ferry Building kitchen', 'Pier 7 xyzzy', "Pier 9 Matt's entrance", 'Pier 12 entrance', 'Pier 70 boardwalk', 'Embarcadero 45 entrance', '9 Embarcadero entrance', 'Pier 201 entrance', 'Spear St 201', 'Ferry Building floor', ''];
  check(`[words] a word that isn't one of them, or a number that isn't a pier on the walk's, and it isn't a line`, not.every((l) => !allowed(l)), J(not.filter((l) => allowed(l))));
  check(`[words] vet() is both checks and the words: the public lines pass, and the two lines that are always safe`, FINE.every((l) => vet(l).ok) && vet(SAFE_LABEL).ok && vet(IDLE_LABEL).ok && !vet('Pier 12 entrance').ok && !vet('Pier 7 xyzzy').ok && NEVER.every((l) => !vet(l).ok), J([...FINE.filter((l) => !vet(l).ok), ...NEVER.filter((l) => vet(l).ok)]));
  // Every name and thing in the lists is itself something that may be said, and no place is a numbered door.
  const names = [...LANDMARKS.map((l) => l.name), ...FEATURES.map((f) => f.name), ...PIERS.map((n) => `Pier ${n}`)];
  check(`[words] every place and every thing in the lists passes both checks itself, and none is the building the walk begins in`, names.every((n) => checked(n).ok) && !names.some((n) => /\d/.test(n.replace(/^Pier \d+$/, ''))) && !names.some((n) => /lobby|market|spro|office/i.test(n)), J(names.filter((n) => !checked(n).ok)));
}
{
  const all = Object.values(STATUS);
  check(`[status] the line under it is one of ${all.length}, word for word, and each passes both checks`, all.length === 6 && all.every((s) => isStatus(s) && checked(s, { most: 72 }).ok && s.length <= 72) && !isStatus('Codex is building this right now!') && !isStatus('') && !isStatus('Working in the office upstairs') && Object.isFrozen(STATUS), J(all.filter((s) => !checked(s).ok)));
  check(`[status] what's shown when a line can't be: a neighbourhood, not a door; and when nothing's been built lately`, SAFE_LABEL === 'Embarcadero waterfront details' && IDLE_LABEL === 'Refining SF waterfront details' && checked(SAFE_LABEL).ok && checked(IDLE_LABEL).ok);
}

// ------------------------------------------------------------------ the model's opinion

{
  const says = (choice, confidence) => async () => ({ answers: { kind: { choice, confidence } } });
  const asked = [];
  const spy = async (state, questions) => (asked.push([state, questions]), { answers: { kind: { choice: 'public_outdoor', confidence: 0.9 } } });
  const r = {
    none: await opinion('Pier 7 boardwalk', null),
    fine: await opinion('Pier 7 boardwalk', spy),
    address: await opinion('Pier 7 boardwalk', says('address', 0.9)),
    interior: await opinion('Pier 7 boardwalk', says('private_interior', SURE)),
    unsure: await opinion('Ferry Building west facade', says('address', 0.39)),
    almost: await opinion('Pier 7 boardwalk', says('private_interior', SURE - 0.01)),
    throws: await opinion('Pier 7 boardwalk', async () => { throw new Error('ECONNREFUSED'); }),
    junk: await opinion('Pier 7 boardwalk', async () => ({ answers: {} })),
    nothing: await opinion('Pier 7 boardwalk', async () => null),
    noConfidence: await opinion('Pier 7 boardwalk', async () => ({ answers: { kind: { choice: 'address' } } })),
  };
  check(`[model] the model is asked what kind of thing a line describes: a public place, the inside of a building, or an address`, r.fine.ok && r.fine.asked && asked.length === 1 && asked[0][0].text === 'Pier 7 boardwalk' && asked[0][1].kind.type === 'choice' && Object.keys(asked[0][1].kind.criteria).join() === 'public_outdoor,private_interior,address', J(asked[0]?.[1]?.kind?.criteria && Object.keys(asked[0][1].kind.criteria)));
  check(`[model] it takes a line away when it's sure (${SURE} or more) that it's an address or indoors`, !r.address.ok && r.address.asked && /address/.test(r.address.why) && !r.interior.ok && /inside/.test(r.interior.why), J([r.address, r.interior]));
  check(`[model] and not when it isn't sure: it's a small model, and the two checks are the rule`, r.unsure.ok && r.almost.ok && r.noConfidence.ok, J([r.unsure, r.almost, r.noConfidence]));
  check(`[model] with no model, or one that doesn't answer or answers nonsense, the line stands on the two checks`, r.none.ok && !r.none.asked && r.throws.ok && !r.throws.asked && r.junk.ok && r.nothing.ok, J([r.none, r.throws, r.junk, r.nothing]));
}

// ------------------------------------------------------------------ what a line of Codex's is read for

{
  // Commit lines as Codex writes them (these are from its log), and what "Building now" makes of each.
  const made = [
    ['Match Pier 17 freight doors, lamps and loading apron to the sidewalk view', 'Pier 17 freight doors'],
    ['Match the Pier 9 Embarcadero entrance and curb lamp to the street elevation', 'Pier 9 Embarcadero entrance'],
    ['Weather the Pier 7 deck and detail the Pier 9 freight elevation', 'Pier 7 boardwalk & Pier 9 freight shed'],
    ['Match Ferry Building west stonework and glazing to the plaza views', 'Ferry Building west facade'],
    ['Model the Ferry Building clock glazing, numeral rings and hands', 'Ferry Building clock tower'],
    ['Set recessed mortar and mottled aggregate into the bocce terrace', 'Bocce courts terrace'],
    ['Match the timber and iron end castings on the Pier 7 benches', 'Pier 7 benches'],
    ['Shape the capped posts and weathered rail fittings on Pier 7', 'Pier 7 railings'],
    ['Weather Pier 7 planks along the timber grain', 'Pier 7 boardwalk'],
    ['Fit the Steuart lamp castings and opal globes to the court view', 'Steuart St street lamps'],
    ['Model the recessed Spear tree wells and broken lower bark', 'Spear St street trees'],
    ['Fit the mapped pay stations to the two Spear sidewalks', 'Spear St sidewalk'],
    ['Separate the weathered shaft and dark finial on the Pier 7 posts', 'Pier 7 details'],
    ['Repaint the bulkheads at Piers 19 and 23', 'Pier 19 & Pier 23 freight shed'],
    ['Lay the promenade paving along the Embarcadero', 'Embarcadero paving'],
    ['Match the Pier 23 café sidewalk entrance to the Waterside Dining photograph', 'Pier 23 café'],
  ];
  const got = made.map(([text]) => compose([{ text, weight: 1 }]).label);
  check(`[places] a line of Codex's is read for the place and the thing built there, and the label is specific: "${made[1][1]}", "${made[2][1]}", "${made[3][1]}" (${made.length} lines from its log)`, made.every(([, want], i) => got[i] === want), J(made.map(([text, want], i) => (got[i] === want ? null : [text, got[i], want])).filter(Boolean)));
  check(`[places] every label is short enough for the panel (${MOST} characters), passes both checks, and is made of known words`, got.every((l) => l.length <= MOST && vet(l).ok), J(got.filter((l) => !vet(l).ok)));
  const near = compose([{ text: 'Fit the street lamps along the Embarcadero', weight: 3 }, { text: 'Lamp heads on the Embarcadero by the curb', weight: 3 }, { text: 'Weather the Pier 5 bulkhead', weight: 1 }]);
  const two = compose([{ text: 'Weather the Pier 7 deck and detail the Pier 9 freight elevation', weight: 4 }, { text: 'Refine the promenade between Pier 7 and Pier 9', weight: 3 }]);
  const long = compose([{ text: 'Harry Bridges Plaza streetcar stop and the Embarcadero Plaza street lamps', weight: 1 }]);
  check(`[places] a street that's what's being built is named with the place it's near; two places built together are both named; and what won't fit in a line is said more shortly`, near.label === 'Embarcadero street lamps near Pier 5' && /^Pier 7 .*& Pier 9 /.test(two.label) && long.label.length <= MOST && vet(long.label).ok && long.label.startsWith('Harry Bridges Plaza'), J([near.label, two.label, long.label]));
  // Nothing of Codex's is copied: whatever else a line says, the label has only the names from the lists.
  const noisy = compose([{ text: 'Rebuild the Pier 9 xyzzy plugh entrance with QWERTY-77 brackets for Zed <b>now</b>', weight: 1 }]);
  check(`[places] nothing Codex wrote is copied into the label: only the names as they're written in the lists`, noisy.label === 'Pier 9 entrance' && compose([{ text: 'pier 39 SIGNAGE and lettering', weight: 1 }]).label === 'Pier 39 signage' && compose([{ text: 'ferry building CLOCK', weight: 1 }]).label === 'Ferry Building clock tower', J(noisy));
  // A line with anything private in it isn't read at all, even for the public place it also names.
  const unread = ['Match the Pier 9 entrance to the walkthrough from the 17th floor office at 201 Spear St', 'Ferry Building clock as seen from the conference room', 'Pier 7 railings, reference photo on my desk', 'Pier 39 signage from the elevator lobby upstairs', 'Match street view near 201 Spear St to Pier 5', 'Pier 3 bulkhead at 45 Embarcadero'];
  check(`[places] a line with an address or anything of upstairs in it isn't read at all, even for the pier it also names (${unread.length})`, unread.every((l) => !readable(l) && mentions(l).length === 0 && compose([{ text: l, weight: 9 }]).label === ''), J(unread.filter((l) => readable(l))));
  check(`[places] a pier that isn't on the walk isn't named, and neither is a number that isn't a pier's; nothing readable, nothing said`, compose([{ text: 'Weather the Pier 70 crane deck', weight: 1 }]).label === '' && mentions('Pier 12 and Pier 1½ sheds').length === 0 && compose([{ text: 'Tidy the shaders and rebuild', weight: 1 }]).label === '' && compose([]).label === '' && compose(null).label === '' && compose([{ text: 42 }, null, { weight: 1 }]).label === '', J(mentions('Pier 70 crane')));
  // What's said more, and more lately, is what's being built.
  const weighed = compose([{ text: 'Refine the Pier 9 entrance arch', weight: 3 }, { text: 'Weather the Pier 7 deck', weight: 0.4 }, { text: 'Match Ferry Building west stonework', weight: 0.1 }]);
  check(`[places] of several places, the one that counts for most is the one named`, weighed.label === 'Pier 9 entrance' && weighed.places[0] === 'Pier 9' && compose([{ text: 'Weather the Pier 7 deck', weight: 0 }, { text: 'Pier 5 bulkhead', weight: -1 }]).label === '', J(weighed));
}

// ------------------------------------------------------------------ what to say

const NOW = Date.parse('2026-12-17T21:30:00-08:00');
const log = (...list) => list.map(([text, ago, street = true], i) => ({ id: `c${i}`, at: NOW - ago * MIN, text, street }));
const LOG = log(['Match the Pier 9 Embarcadero entrance and curb lamp to the street elevation', 4], ['Weather the Pier 7 deck and detail the Pier 9 freight elevation', 20], ['Match Ferry Building west stonework and glazing to the plaza views', 60]);
const turn = (said, { ago = 1, active = true } = {}) => ({ active, at: NOW - ago * MIN, started: NOW - 10 * MIN, ended: active ? 0 : NOW - ago * MIN, said: said.map((text, i) => ({ text, at: NOW - (ago + said.length - 1 - i) * MIN, final: !active && i === said.length - 1 })) });
{
  const building = decide({ session: turn(['Looking at Pier 5 next: the bulkhead timbers and the fender piles.', 'Reshaping the Pier 5 bulkhead fenders against the reference.']), commits: LOG, terminal: 'working', now: NOW });
  check(`[decide] a turn is under way: the place Codex says it's working on, "Codex is building this right now"`, building.label === 'Pier 5 freight shed' && building.status === STATUS.active && building.mode === 'active', J(building));
  const looking = decide({ session: turn(['Reading the reference photographs before changing anything.']), commits: LOG, terminal: 'working', now: NOW });
  check(`[decide] until it has named a place in this turn, the place it last finished`, looking.label === 'Pier 9 Embarcadero entrance' && looking.status === STATUS.active, J(looking));
  const checking = decide({ session: turn(['Refining the Ferry Building clock tower hands.', 'All seven route checks passed, including the walk from Spear to Pier 39 and onward to Pier 7, Pier 9, Pier 17 and Pier 23.']), commits: LOG, terminal: 'working', now: NOW });
  check(`[decide] a line about checking the work (it names every place on the way round) doesn't change what's being built`, checking.label === 'Ferry Building clock tower', J(checking));
  const hidden = decide({ session: turn(['Matching the conference room rug to the walkthrough from the 17th floor at 201 Spear St.']), commits: [], terminal: 'working', now: NOW });
  check(`[decide] building something that can't be named (upstairs): the neighbourhood, "Codex is working along the waterfront", and not a word of what it is`, hidden.label === SAFE_LABEL && hidden.status === STATUS.safe && !/conference|17th|201|rug/.test(J(hidden)), J(hidden));
  const hiddenWithLog = decide({ session: turn(['Matching the conference room rug to the walkthrough from the 17th floor.']), commits: LOG, terminal: 'working', now: NOW });
  check(`[decide] … or, if it built something on the street lately, that`, hiddenWithLog.label === 'Pier 9 Embarcadero entrance' && !/conference|17th/.test(J(hiddenWithLog)), J(hiddenWithLog));
}
{
  const idleTurn = turn(['Refined the Pier 9 entrance from the Embarcadero. The curb lamp now matches the street elevation.'], { ago: 3, active: false });
  const shipped = decide({ session: idleTurn, commits: LOG, terminal: 'waiting', now: NOW });
  check(`[decide] it finished a few minutes ago and is waiting: that place, "Just shipped · live on the walk now"`, shipped.label === 'Pier 9 Embarcadero entrance' && shipped.status === STATUS.shipped && shipped.mode === 'shipped', J(shipped));
  const at = (ago) => decide({ session: null, commits: log(['Weather the Pier 7 deck and detail the Pier 9 freight elevation', ago]), terminal: 'waiting', now: NOW });
  const [latest, recent, idle] = [at(120), at(600), at(27 * 60)];
  check(`[decide] a few hours ago: "Latest build"; earlier today: "Most recent build"; since yesterday, nothing: "Refining SF waterfront details", waiting`, latest.status === STATUS.latest && latest.label === 'Pier 7 boardwalk & Pier 9 freight shed' && recent.status === STATUS.recent && recent.label === latest.label && idle.label === IDLE_LABEL && idle.status === STATUS.idle && idle.mode === 'idle', J([latest, recent, idle]));
  check(`[decide] the vague line is only for when Codex is idle with nowhere lately to name: with nothing at all to go on, that's what it is`, decide({ now: NOW }).label === IDLE_LABEL && decide({ session: null, commits: [], terminal: '', now: NOW }).status === STATUS.idle && at(AGO.recent / MIN - 1).label !== IDLE_LABEL, J(decide({ now: NOW })));
  const upstairs = decide({ session: null, commits: log(['Set the conference rug into oak and lower the west solar shade', 3, false], ['Match the reception window nook to the office walkthrough', 5], ['Weather the Pier 7 deck', 50]), terminal: 'waiting', now: NOW });
  check(`[decide] a commit of upstairs isn't what was shipped: by the files it touched, or by what it says. The last one of the street is`, upstairs.label === 'Pier 7 boardwalk' && upstairs.status === STATUS.latest && !/conference|office|reception/.test(J(upstairs)), J(upstairs));
  const stale = decide({ session: turn(['Reshaping the Pier 5 bulkhead.'], { ago: QUIET / MIN + 5 }), commits: LOG, terminal: '', now: NOW });
  const waiting = decide({ session: turn(['Reshaping the Pier 5 bulkhead.']), commits: LOG, terminal: 'waiting', now: NOW });
  check(`[decide] a turn that's said nothing for ${QUIET / MIN} minutes, or a terminal waiting to be asked, isn't building`, stale.mode !== 'active' && waiting.mode !== 'active' && stale.status !== STATUS.active && waiting.status === STATUS.shipped, J([stale.mode, waiting.mode]));
  const answered = decide({ session: turn(['The Ferry Building clock tower is already matched; nothing to change there.'], { ago: 2, active: false }), commits: log(['Weather the Pier 7 deck', 90]), terminal: 'waiting', now: NOW });
  check(`[decide] a turn that only answered a question shipped nothing: what's named is what was last committed`, answered.label === 'Pier 7 boardwalk' && answered.status === STATUS.latest, J(answered));
  const ev = evidence({ session: idleTurn, commits: LOG, now: NOW });
  check(`[decide] what's read is weighed: what it's saying and what it just committed for most, older commits for less`, ev.length === 4 && ev.every((l) => l.weight > 0 && typeof l.text === 'string') && ev[1].weight > ev[2].weight && ev[2].weight > ev[3].weight, J(ev.map((l) => +l.weight.toFixed(2))));
  check(`[decide] whatever it's given, it answers with a label and one of the known lines`, [{}, { session: {} }, { session: { said: [null, { text: 5 }] }, commits: [null, {}, { text: 'x' }] }, { commits: 'no' === 'yes' ? [] : [{ at: NaN, text: 'Pier 7' }] }].every((x) => { const d = decide({ ...x, now: NOW }); return vet(d.label).ok && isStatus(d.status); }));
}
{
  const ok = await settle({ label: 'Pier 9 Embarcadero entrance', status: STATUS.active });
  const forced = await Promise.all(['201 Spear St lobby', 'Pier 9 office entrance', 'Pier 7 desk', 'the 17th floor', 'Pier 12 entrance', 'Pier 9 <script>', '', null, 'Embarcadero conference room'].map((label) => settle({ label, status: STATUS.active })));
  check(`[settle] the last word before writing: a good line stands as it is`, ok.label === 'Pier 9 Embarcadero entrance' && ok.status === STATUS.active && !ok.safe, J(ok));
  check(`[settle] a line that fails either check never gets written: "${SAFE_LABEL}" goes in its place, with the line that goes with it`, forced.every((f) => f.label === SAFE_LABEL && f.status === STATUS.safe && f.safe && !/201|office|desk|17th|script|conference/.test(f.label + f.status)), J(forced.map((f) => [f.label, f.why])));
  const badStatus = await settle({ label: 'Pier 7 boardwalk', status: 'Working from the office upstairs' });
  check(`[settle] nor a line under it that isn't one of the six`, badStatus.label === 'Pier 7 boardwalk' && badStatus.status === STATUS.safe && badStatus.safe, J(badStatus));
  const asked = [];
  const veto = await settle({ label: 'Pier 7 boardwalk', status: STATUS.latest }, async (s) => (asked.push(s.text), { answers: { kind: { choice: 'private_interior', confidence: 0.9 } } }));
  const unsure = await settle({ label: 'Ferry Building west facade', status: STATUS.latest }, async () => ({ answers: { kind: { choice: 'address', confidence: 0.39 } } }));
  const safeNotAsked = await settle({ label: IDLE_LABEL, status: STATUS.idle }, async (s) => (asked.push(s.text), { answers: { kind: { choice: 'address', confidence: 1 } } }));
  check(`[settle] the model, when it's sure, takes a line away too; when it isn't, the line stands; and the two safe lines aren't its to take`, veto.label === SAFE_LABEL && veto.safe && unsure.label === 'Ferry Building west facade' && !unsure.safe && safeNotAsked.label === IDLE_LABEL && safeNotAsked.status === STATUS.idle && asked.join() === 'Pier 7 boardwalk', J([veto, unsure, safeNotAsked, asked]));
}

// ------------------------------------------------------------------ thousands of lines with private things in them

{
  // A generator that's the same every run.
  let seed = 20261217;
  const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
  const pick = (list) => list[Math.floor(rnd() * list.length)];
  const PUBLIC = ['Pier 7', 'Pier 9', 'Pier 39', 'Pier 5', 'Piers 19 and 23', 'the Ferry Building', 'Harry Bridges Plaza', 'the Embarcadero', 'Steuart', 'Howard St', 'the bocce courts', 'the Exploratorium', 'Rincon Park', 'Pier 70', 'Pier 12'];
  const THING = ['deck', 'entrance', 'west facade', 'lamps', 'railings', 'stonework', 'benches', 'paving', 'signage', 'freight doors', 'clock', 'windows', 'shaders', 'normals'];
  const PRIVATE = ['201 Spear St', '201 Spear', 'the 17th floor', '17th-floor office', 'the elevator', 'upstairs', 'the office', 'my desk', 'the conference room', 'Suite 1700', 'the reception desk', 'One Market', 'the SPRO counter', 'the ping pong room', 'the rooftop deck', 'the tenant lounge', 'door number 201', '45 Embarcadero', '100 Howard St', 'matt@example.com', 'https://example.com/private', '/Users/matt/secret.json', '415-555-0134', 'the wifi password', 'Level 17', 'the lift corridor', 'the meeting room whiteboard', '#1700'];
  const VERB = ['Match', 'Weather', 'Refine', 'Model', 'Fit', 'Rebuild', 'Looking at', 'Reshaping'];
  const line = (withPrivate) => {
    const parts = [pick(VERB), 'the', pick(PUBLIC), pick(THING)];
    if (rnd() < 0.5) parts.push('and the', pick(PUBLIC), pick(THING));
    if (withPrivate) parts.splice(1 + Math.floor(rnd() * parts.length), 0, pick(['near', 'from', 'at', 'beside', 'as seen from', '—']), pick(PRIVATE));
    if (rnd() < 0.2) parts.push(String(Math.floor(rnd() * 9000)));
    return parts.join(' ');
  };
  // Nothing of the PRIVATE list, by any word of it, and no number that isn't one of the walk's piers.
  const LEAK = /201|spear st\b.*\d|\d+(?:st|nd|rd|th)\b|floor|elevator|upstairs|office|desk|conference|suite|reception|market|spro|ping|rooftop|tenant|lounge|number|@|https?|\/|users|secret|wifi|password|level|lift|corridor|meeting|whiteboard|#|lobby|matt|555/i;
  const piersOnly = (label) => (label.replace(/\bPiers?\s+\d{1,2}\b|&\s*\d{1,2}\b|\band\s+\d{1,2}\b/g, '').match(/\d/) === null) && [...label.matchAll(/\d+/g)].every((m) => PIERS.includes(+m[0]));
  let n = 0;
  let named = 0;
  let unreadWithPrivate = 0;
  const leaks = [];
  for (let i = 0; i < 4000; i++) {
    const lines = Array.from({ length: 1 + Math.floor(rnd() * 4) }, () => ({ text: line(rnd() < 0.6), weight: 0.2 + rnd() * 4 }));
    const { label } = compose(lines);
    n++;
    if (label) named++;
    if (label && (LEAK.test(label) || !piersOnly(label) || !vet(label).ok || label.length > MOST)) leaks.push([label, lines.map((l) => l.text)]);
  }
  for (let i = 0; i < 2000; i++) if (mentions(line(true)).length === 0) unreadWithPrivate++;
  check(`[fuzz] ${n} made-up batches of Codex lines, most with something private in them (the address, a floor, the office, a desk, a room, a name, a file, a phone number): not one label has any of it, or any number but a pier's`, leaks.length === 0 && named > n / 4, J({ named, leaks: leaks.slice(0, 3) }));
  check(`[fuzz] every one of 2000 lines with something private in it is thrown away whole, unread`, unreadWithPrivate === 2000, String(unreadWithPrivate));
  // The same through the whole decision, turns and commits and all: and through the last word.
  const bad = [];
  let specific = 0;
  for (let i = 0; i < 1500; i++) {
    const said = Array.from({ length: Math.floor(rnd() * 4) }, () => line(rnd() < 0.6));
    const commitsIn = Array.from({ length: Math.floor(rnd() * 5) }, (_, k) => ({ at: NOW - (k * 30 + rnd() * 2000) * MIN, text: line(rnd() < 0.5), street: rnd() < 0.8 }));
    const want = decide({ session: rnd() < 0.8 ? turn(said, { ago: rnd() * 40, active: rnd() < 0.5 }) : null, commits: commitsIn, terminal: pick(['working', 'waiting', '']), now: NOW });
    const final = await settle(want);
    if (final.label !== SAFE_LABEL && final.label !== IDLE_LABEL) specific++;
    if (LEAK.test(final.label) || LEAK.test(final.status) || LEAK.test(want.why) || !vet(final.label).ok || !isStatus(final.status) || !piersOnly(final.label) || final.label !== want.label) bad.push([final, want.why]);
    // … and it's a line the page itself will show as it is (src/stream/Sidebar.js reads it by the stream's rules).
    const shown = readSidebar({ building: { label: final.label, status: final.status } }).building;
    if (shown.label !== final.label || shown.status !== final.status) bad.push(['the page would not show it', final]);
  }
  check(`[fuzz] 1500 made-up sessions and logs through the whole decision: the label, the line under it and the note for the log are all clean, and the page shows each as written`, bad.length === 0 && specific > 300, J({ specific, bad: bad.slice(0, 3) }));
}

// ------------------------------------------------------------------ writing it

const TMP = await fs.mkdtemp(path.join(os.tmpdir(), 'building-status-test-'));
try {
  const SIDEBAR = `{
  "support": {
    "show": true,
    "url": "https://buymeacoffee.com/example",
    "label": "Support the build",
    "goal": { "label": "Monthly goal", "raised": 0, "target": 500, "unit": "$", "period": "mo" }
  },
  "notice": "Back at 9 — \\"label\\": \\"status\\" { } ☕",
  "building": { "label": "Refining SF waterfront details", "status": "Waiting for next 2h chat vote winner" }
}
`;
  const want = { label: 'Pier 9 Embarcadero entrance', status: STATUS.active };
  {
    const out = patch(SIDEBAR, want);
    const was = JSON.parse(SIDEBAR);
    const now = JSON.parse(out);
    const masked = (t, b) => t.replace(J(b.label), '<L>').replace(J(b.status), '<S>');
    check(`[sidebar] only "label" and "status" inside "building" are changed`, now.building.label === want.label && now.building.status === want.status && Object.keys(now.building).join() === 'label,status', J(now.building));
    check(`[sidebar] the support card and the notice are untouched: the same values, and the same text to the letter (a "label" of the support card's own, and the word in the notice, are not mistaken for it)`, J(now.support) === J(was.support) && now.notice === was.notice && now.support.label === 'Support the build' && now.support.goal.label === 'Monthly goal' && masked(out, want) === masked(SIDEBAR, was.building) && out.slice(0, out.indexOf('"building"')) === SIDEBAR.slice(0, SIDEBAR.indexOf('"building"')), J([out.length, SIDEBAR.length]));
    check(`[sidebar] the same again changes nothing (the very same text back)`, patch(out, want) === out);
  }
  {
    // However the host has written the file.
    const forms = {
      'one line': '{"support":{"show":false},"notice":"","building":{"label":"a","status":"b"}}',
      'tabs and CRLF': '{\r\n\t"notice": "hi",\r\n\t"building": {\r\n\t\t"status": "b",\r\n\t\t"label": "a"\r\n\t},\r\n\t"support": { "show": true }\r\n}\r\n',
      'a title the host gave, and more': '{ "building": { "title": "Pier 39 sea lions", "label": "a", "state": "building", "status": "b", "at": 12 }, "support": { "label": "x", "status": "y" }, "notice": "n" }',
      'only a label': '{ "notice": "", "building": { "label": "a" }, "support": {} }',
      'only a status': '{ "building": {"status":"b"} }',
      'an empty building': '{ "support": { "show": true }, "building": {} }',
      'no building': '{\n  "support": { "show": true },\n  "notice": "n"\n}\n',
      'nothing': '{}',
      'building first, values with brackets in them': '{ "building": { "label": "a } ] \\" {", "status": "b, \\"label\\": 1" }, "notice": "}" }',
    };
    const bad = [];
    for (const [name, text] of Object.entries(forms)) {
      const out = patch(text, want);
      let now = null;
      try {
        now = JSON.parse(out);
      } catch {}
      const was = JSON.parse(text);
      const expect = { ...was, building: { ...(was.building ?? {}), ...want } };
      if (!now || J(now) !== J(expect)) bad.push([name, out]);
      // (Everything before and after "building" is the same text.)
      else if (text.includes('"building"') && (out.slice(0, out.indexOf('"building"')) !== text.slice(0, text.indexOf('"building"')) || patch(out, want) !== out)) bad.push([name, 'the rest changed', out]);
    }
    check(`[sidebar] however the file is written (${Object.keys(forms).length} ways: one line, tabs, a title the host gave, no "building" at all), the result is the same settings with those two changed`, bad.length === 0, J(bad));
    const titled = JSON.parse(patch(forms['a title the host gave, and more'], want));
    check(`[sidebar] a title the host has given, and anything else in "building", stays: the page shows the host's word first`, titled.building.title === 'Pier 39 sea lions' && titled.building.state === 'building' && titled.building.at === 12 && titled.support.label === 'x' && titled.support.status === 'y' && readSidebar(titled).building.title === 'Pier 39 sea lions', J(titled));
  }
  {
    const not = ['', 'not json', '{ "building": ', '[]', '"text"', '42', 'null', '{ "building": [] }', '{ "building": "Pier 7" }'];
    check(`[sidebar] a file that isn't settings (${not.length} kinds) is left alone; so is one that says "auto": false (the host is writing it by hand)`, not.every((t) => patch(t, want) === null) && patch('{ "building": { "auto": false, "label": "by hand", "status": "s" } }', want) === null, J(not.filter((t) => patch(t, want) !== null)));
    const quoted = JSON.parse(patch(SIDEBAR, { label: 'A "B" \\ C', status: 'é · —' }));
    check(`[sidebar] what's written is written as JSON, whatever is in it`, quoted.building.label === 'A "B" \\ C' && quoted.building.status === 'é · —', J(quoted.building));
  }
  {
    const file = path.join(TMP, 'sidebar.json');
    await fs.writeFile(file, SIDEBAR);
    const ino = (await fs.stat(file)).ino;
    const first1 = await write(file, want);
    const text = await fs.readFile(file, 'utf8');
    const ino2 = (await fs.stat(file)).ino;
    const mtime = (await fs.stat(file)).mtimeMs;
    const again = await write(file, want);
    const left = (await fs.readdir(TMP)).filter((f) => f !== 'sidebar.json');
    check(`[sidebar] written to a file beside it and moved over it (a page reading sees the old or the new, never half): the file is replaced whole, and nothing is left behind`, first1 === 'written' && text === patch(SIDEBAR, want) && ino2 !== ino && left.length === 0, J({ first1, left }));
    check(`[sidebar] when it says that already, the file isn't touched`, again === 'same' && (await fs.stat(file)).mtimeMs === mtime && (await fs.stat(file)).ino === ino2 && J(await read(file)) === J({ ...want, auto: true }), J([again, await read(file)]));
    const hand = path.join(TMP, 'hand.json');
    const byHand = '{ "building": { "auto": false, "label": "Something by hand", "status": "Back soon" }, "notice": "x" }';
    await fs.writeFile(hand, byHand);
    const broken = path.join(TMP, 'broken.json');
    await fs.writeFile(broken, '{ "building": ');
    const r = { hand: await write(hand, want), broken: await write(broken, want), missing: await write(path.join(TMP, 'none.json'), want) };
    check(`[sidebar] "auto": false, a broken file and a missing one are all left exactly as they are`, r.hand === 'left' && r.broken === 'unreadable' && r.missing === 'missing' && (await fs.readFile(hand, 'utf8')) === byHand && (await fs.readFile(broken, 'utf8')) === '{ "building": ' && !(await fs.stat(path.join(TMP, 'none.json')).catch(() => null)) && (await read(broken)) === null && (await read(hand)).auto === false, J(r));
    for (const f of ['hand.json', 'broken.json', 'sidebar.json']) await fs.rm(path.join(TMP, f));
  }

  // ---------------------------------------------------------------- reading Codex (a made-up one)

  const CODEX_DIR = path.join(TMP, 'codex');
  const REPO = path.join(TMP, 'game');
  const SESSIONS = path.join(TMP, 'sessions');
  const SECRET = 'zebra-secret-17';
  const iso = (ms) => new Date(ms).toISOString();
  const T0 = Date.now();
  const event = (ms, type, payload) => J({ timestamp: iso(ms), type, payload });
  const says = (ms, phase, text, role = 'assistant') => event(ms, 'response_item', { type: 'message', role, phase, content: [{ type: role === 'assistant' ? 'output_text' : 'input_text', text }] });
  const sessionText = (active) =>
    [
      event(T0 - 60 * MIN, 'session_meta', { id: 'x', cwd: CODEX_DIR, instructions: `Work near 201 Spear St. ${SECRET}` }),
      says(T0 - 50 * MIN, undefined, `Refine Pier 39, Alcatraz Landing and the lobby at 201 Spear St (${SECRET}).`, 'user'),
      event(T0 - 49 * MIN, 'event_msg', { type: 'task_started' }),
      says(T0 - 48 * MIN, 'commentary', 'Looking at the Ferry Building clock first.'),
      event(T0 - 40 * MIN, 'event_msg', { type: 'task_complete', last_agent_message: 'Done.' }),
      J({ timestamp: iso(T0 - 39 * MIN), type: 'compacted', payload: { message: `Pier 39 ${'x'.repeat(260 << 10)}` } }),
      'not json at all {',
      event(T0 - 6 * MIN, 'event_msg', { type: 'task_started' }),
      says(T0 - 5 * MIN, 'commentary', `Comparing with the walkthrough from the 17th floor office at 201 Spear St (${SECRET}) before touching the Pier 9 entrance.`),
      event(T0 - 4 * MIN, 'response_item', { type: 'function_call', name: 'shell', arguments: `{"cmd":"ls ${SECRET}"}` }),
      says(T0 - 2 * MIN, 'commentary', 'Reshaping the Pier 9 entrance arch and its curb lamp along the Embarcadero.'),
      ...(active ? [] : [says(T0 - 1 * MIN, 'final_answer', 'Refined the Pier 9 entrance from the Embarcadero. All seven route checks passed, from Spear to Pier 39.'), event(T0 - 1 * MIN, 'event_msg', { type: 'task_complete', last_agent_message: 'Refined.' })]),
      '',
    ].join('\n');
  {
    const a = readSession(sessionText(true));
    const b = readSession(sessionText(false));
    check(`[codex] the end of its session says whether a turn is under way, and what it has said in it (and only that: not what it was asked, not what it ran)`, a.active && a.said.length === 2 && a.said.every((m) => !m.final) && /Pier 9 entrance arch/.test(a.said[1].text) && !a.said.some((m) => /Pier 39|Alcatraz|ls /.test(m.text)) && Math.abs(a.at - (T0 - 2 * MIN)) < 1000 && Math.abs(a.started - (T0 - 6 * MIN)) < 1000, J({ active: a.active, n: a.said.length, lines: a.lines }));
    check(`[codex] a turn that's finished isn't under way, and its summing-up is marked as that; a line too long to be anything but its whole history, and one that isn't JSON, are passed over`, !b.active && b.said.length === 3 && b.said[2].final && Math.abs(b.ended - (T0 - 1 * MIN)) < 1000 && a.lines === 9 && readSession('').lines === 0 && !readSession('garbage\n{}\n').active, J({ active: b.active, n: b.said.length, lines: a.lines }));
    // (What it said with the address in it is in `said`: it's status.mjs that doesn't read it. Shown here end to end.)
    const d = decide({ session: a, commits: [], terminal: 'working', now: T0 });
    check(`[codex] of what it said, the line with the address and the office in it isn't read; the one after it is: "${d.label}"`, a.said[0].text.includes('201 Spear') && d.label === 'Pier 9 Embarcadero entrance' && d.status === STATUS.active && !J(d).includes(SECRET), J(d));
  }
  {
    await fs.mkdir(path.join(SESSIONS, '2026/12/13'), { recursive: true });
    await fs.mkdir(path.join(SESSIONS, '2026/12/17'), { recursive: true });
    const ours = path.join(SESSIONS, '2026/12/13/rollout-ours.jsonl');
    const other = path.join(SESSIONS, '2026/12/17/rollout-other.jsonl');
    const old = path.join(SESSIONS, '2026/12/13/rollout-old.jsonl');
    await fs.writeFile(ours, sessionText(true));
    // (Another session, newer, begun somewhere else: somebody's other work. And one of ours from last week.)
    await fs.writeFile(other, [event(T0, 'session_meta', { cwd: path.join(TMP, 'elsewhere') }), event(T0, 'event_msg', { type: 'task_started' }), says(T0, 'commentary', 'Rebuilding the Pier 39 signage.'), ''].join('\n'));
    await fs.writeFile(old, sessionText(false));
    await fs.utimes(ours, new Date(T0 - 2 * MIN), new Date(T0 - 2 * MIN));
    await fs.utimes(old, new Date(T0 - 8 * 24 * 3600e3), new Date(T0 - 8 * 24 * 3600e3));
    await fs.writeFile(path.join(SESSIONS, 'notes.txt'), 'not a session');
    const files = await sessionFiles({ sessions: SESSIONS, now: T0 });
    const s = await session({ sessions: SESSIONS, roots: [CODEX_DIR, REPO], now: T0 });
    check(`[codex] its session is the newest one begun where Codex works: not a newer one begun elsewhere, not last week's`, files.length === 2 && files[0].file === other && (await sessionCwd(ours)) === CODEX_DIR && s?.file === ours && s.active && s.said.length === 2, J({ files: files.map((f) => path.basename(f.file)), got: s && path.basename(s.file) }));
    check(`[codex] with no session to be found, there's none (and nothing breaks)`, (await session({ sessions: path.join(TMP, 'nowhere'), roots: [CODEX_DIR], now: T0 })) === null && (await session({ sessions: SESSIONS, roots: [path.join(TMP, 'not-here')], now: T0 })) === null && (await sessionCwd(path.join(TMP, 'none'))) === '');
  }

  // A git repo as Codex's is: the street's files, the office's, and commits of each, the newest a few minutes old.
  const git = (args, at) => execFileSync('git', ['-C', REPO, '-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, ...(at ? { GIT_AUTHOR_DATE: iso(at), GIT_COMMITTER_DATE: iso(at) } : {}) } });
  await fs.mkdir(path.join(REPO, 'src/world'), { recursive: true });
  execFileSync('git', ['init', '-q', '-b', 'main', REPO]);
  const COMMITS = [
    ['Begin the street and the rooms above it', ['Lobby.js', 'Street.js', 'Office.js'], 40],
    ['Model the divided west-wing windows and arcade stonework at the Ferry Building', ['Street.js'], 34],
    ['Set the conference rug into oak and lower the west solar shade', ['Office.js'], 31],
    ['Model the raised Spear canopy lip and suspended glass', ['Street.js'], 28],
    ['Fit the opal globe castings along the Steuart court', ['Street.js'], 25],
    ['Match Ferry Building west stonework and glazing to the plaza views', ['Street.js'], 22],
    ['Weather the Pier 7 deck and detail the Pier 9 freight elevation', ['Street.js'], 19],
    ['Model the recessed light cups in the 201 Spear lobby', ['Street.js'], 16],
    ['Tidy the build scripts', ['Street.js'], 13],
    ['Match the Pier 9 Embarcadero entrance and curb lamp to the street elevation', ['Street.js'], 10],
  ];
  const ids = {};
  for (const [i, [text, files, ago]] of COMMITS.entries()) {
    for (const f of files) await fs.writeFile(path.join(REPO, 'src/world', f), f === 'Lobby.js' ? `import './Street.js';\n// ${i}\n` : `// ${text}\n`);
    git(['add', '-A']);
    git(['commit', '-q', '-m', text], T0 - ago * MIN);
    ids[text] = git(['rev-parse', '--short', 'HEAD']).trim();
  }
  {
    const got = await commits({ repo: REPO, branch: 'main' });
    const office = got.find((c) => /conference rug/.test(c.text));
    check(`[codex] its commits, newest first, each with when it was made; one that touched the office's files is marked as not of the street`, got.length === COMMITS.length && got[0].text === COMMITS.at(-1)[0] && Math.abs(got[0].at - (T0 - 10 * MIN)) < 1500 && got.every((c, i) => i === 0 || c.at <= got[i - 1].at) && office.street === false && got.filter((c) => !c.street).length === 2 && got[0].id === ids[COMMITS.at(-1)[0]], J(got.map((c) => [c.id, c.street])));
    check(`[codex] a repo or a branch that isn't there gives no commits; with no terminal to ask, nothing is asked`, (await commits({ repo: path.join(TMP, 'nowhere'), branch: 'main' })).length === 0 && (await commits({ repo: REPO, branch: 'no-such-branch' })).length === 0 && (await terminal({ tmux: '' })) === '' && (await terminal({ tmux: 'no-such-session-building-status-test' })) === '');
    const d = decide({ session: null, commits: got, terminal: 'waiting', now: T0 });
    check(`[codex] from the log alone: what was last shipped, "${d.label}"`, d.label === 'Pier 9 Embarcadero entrance' && d.status === STATUS.shipped, J(d));
  }

  // ---------------------------------------------------------------- "Recently changed"

  // A before-and-after picture as the galleries have them: two views side by side on paper. (Made here: a BMP, then a JPEG by sips.)
  const picture = path.join(TMP, 'picture.jpg');
  {
    const [W, H] = [640, 280];
    const row = (W * 3 + 3) & ~3;
    const bmp = Buffer.alloc(54 + row * H);
    bmp.write('BM');
    bmp.writeUInt32LE(bmp.length, 2);
    bmp.writeUInt32LE(54, 10);
    bmp.writeUInt32LE(40, 14);
    bmp.writeInt32LE(W, 18);
    bmp.writeInt32LE(H, 22);
    bmp.writeUInt16LE(1, 26);
    bmp.writeUInt16LE(24, 28);
    bmp.writeUInt32LE(row * H, 34);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const view = y >= 40 && y < 250 && ((x >= 12 && x < 312) || (x >= 328 && x < 628));
        const c = view ? [150 + ((x * 7) % 40), 110 + ((y * 5) % 50), x < 320 ? 90 : 60] : [235, 242, 245]; // (BGR: blue-grey views on cream paper)
        bmp.set(c, 54 + (H - 1 - y) * row + x * 3);
      }
    }
    await fs.writeFile(path.join(TMP, 'picture.bmp'), bmp);
    execFileSync('/usr/bin/sips', ['-s', 'format', 'jpeg', path.join(TMP, 'picture.bmp'), '--out', picture], { stdio: 'ignore' });
  }
  const GALLERIES = path.join(CODEX_DIR, 'outputs');
  await fs.mkdir(GALLERIES, { recursive: true });
  const section = (name, alt, heading, caption = 'Identical game camera and field of view') => `<section><h2>${heading}</h2><img src="${name}" alt="${alt}"><p>${caption}</p></section>`;
  const page = async (file, title, ...sections) => {
    await fs.writeFile(path.join(GALLERIES, file), `<html><head><title>${title}</title></head><body><h1>${title}</h1>${sections.join('\n')}</body></html>`);
    for (const s of sections) await fs.copyFile(picture, path.join(GALLERIES, /src="([^"]+)"/.exec(s)[1]));
  };
  await page('ferry-building-west-wing.html', 'Ferry Building west wing', section('ferry-detail47-wing-change.jpg', 'Before and After', 'West-wing windows and arcade stonework'));
  await page('conference-rug.html', 'Conference room', section('office-rug-before.jpg', 'Before and After', 'The conference rug set into oak'));
  await page('spear-canopy.html', 'Spear canopy', section('spear-detail44-glass-change.jpg', 'Before and After', 'The raised canopy lip and suspended glass'));
  await page('steuart-court-globes.html', 'Steuart court', section('steuart-globes-before.jpg', 'Before and After', 'Opal globe castings', 'Seen from beside the reception desk'));
  await page(
    'ferry-west-stone-and-reflections.html',
    'Ferry Building west stonework',
    section('ferry-west54-photo.jpg', 'Archived street photograph · cropped and Game · west sidewalk', 'West stonework against the photograph', 'A street photograph, with cars and people'),
    section('ferry-west54-approach.jpg', 'Before and After', 'West stonework and glazing from the plaza'),
  );
  await page('pier-seven-boardwalk-and-freight-shed.html', 'Pier 7 boardwalk and freight shed', section('pier-boardwalk55-deck.jpg', 'Before · detail from Pier 7 and After · same camera and lens', 'Weathered Pier 7 deck'));
  await page('spear-light-cups.html', 'Lobby light cups', section('spear-detail37-cups-change.jpg', 'Before and After', 'Recessed light cups'));
  await page(
    'pier-nine-embarcadero-entrance.html',
    'Pier 9 Embarcadero entrance',
    section('pier-nine56-lamp.jpg', 'Before and After', 'The curb lamp at the Pier 9 entrance'),
    section('pier-nine56-office.jpg', 'Before and After', 'The office entrance in the right wing'),
    section('pier-nine56-photo.jpg', 'Photograph · detail and Game · detail', 'The entrance against the photograph'),
  );
  const QUEUE = path.join(TMP, 'idea-queue.md');
  await fs.writeFile(QUEUE, '# Ideas\n\n## Approved\n- SF-01: Sea lions on the Pier 39 floats. Source: chat\n- SF-02: A desk lamp in the 17th floor office at 201 Spear St. Source: chat\n- SF-03: Fog over the Bay Bridge. Source: chat\n\n## Waiting\n- SF-04: Something else. Source: chat\n');
  const STAGED = path.join(TMP, 'state/feed');
  const PUBLIC = path.join(TMP, 'public/stream');
  const DIST = path.join(TMP, 'dist/stream');
  for (const dir of [PUBLIC, DIST]) {
    await fs.mkdir(path.join(dir, 'img'), { recursive: true });
    // (What was there before: an old feed with its picture, and something in the folder that isn't the feed's.)
    await fs.writeFile(path.join(dir, 'feed.json'), J({ branch: 'main', head: 'aaaaaaa', entries: [{ id: 'aaaaaaa', time: iso(T0 - 9e8), text: 'Old build', place: 'street', image: 'img/old-build7-view.jpg', size: [640, 280], before: [1, 1, 2, 2], after: [3, 1, 2, 2] }] }));
    await fs.copyFile(picture, path.join(dir, 'img/old-build7-view.jpg'));
    await fs.writeFile(path.join(dir, 'img/keep.txt'), 'not the feed’s');
  }
  const feedArgs = [`--repo=${REPO}`, '--branch=main', `--codex=${CODEX_DIR}`, `--queue=${QUEUE}`];
  const FEED_SCRIPT = path.join(ROOT, 'scripts/stream-feed.mjs');
  const WANT = ['Match the Pier 9 Embarcadero entrance and curb lamp to the street elevation', 'Weather the Pier 7 deck and detail the Pier 9 freight elevation', 'Match Ferry Building west stonework and glazing to the plaza views', 'Model the divided west-wing windows and arcade stonework at the Ferry Building'];
  {
    const made = await refresh({ script: FEED_SCRIPT, staged: STAGED, to: [PUBLIC, DIST, path.join(TMP, 'not-there/stream')], args: feedArgs });
    const feed = JSON.parse(await fs.readFile(path.join(DIST, 'feed.json'), 'utf8'));
    const texts = feed.entries.map((e) => e.text);
    check(`[feed] "Recently changed" is made again from Codex's newest commits: the Pier 9 entrance, Pier 7 and Pier 9, the Ferry Building (${WANT.length} builds, newest first)`, made.ok && made.entries === WANT.length && J(texts) === J(WANT) && made.newest === ids[WANT[0]] && feed.head === ids[COMMITS.at(-1)[0]] && feed.entries[0].id === ids[WANT[0]], J({ made, texts }));
    check(`[feed] a picture that's named for what it shows counts when its own description says "Before and After" (the newest galleries); one that sets the game beside a photograph of the street never does`, feed.entries.map((e) => e.image).join() === 'img/pier-nine56-lamp.jpg,img/pier-boardwalk55-deck.jpg,img/ferry-west54-approach.jpg,img/ferry-detail47-wing-change.jpg' && feed.entries.every((e) => e.size.join() === '640,280' && e.before[2] > 250 && e.after[0] > e.before[0] + 250), J(feed.entries.map((e) => [e.image, e.before, e.after])));
    const all = J(feed);
    check(`[feed] left out, each with its picture: the conference rug (upstairs, by its files), the building's own canopy (the second check), the lobby whose line had the address in it, a picture taken "beside the reception desk", and one of "the office entrance"`, !/conference|canopy|201|light cups|globe|office|reception|rug/i.test(all) && feed.entries.every((e) => showable(e) && checked(e.text).ok), all.slice(0, 300));
    const imgs = async (dir) => (await fs.readdir(path.join(dir, 'img'))).sort().join();
    const wantImgs = 'ferry-detail47-wing-change.jpg,ferry-west54-approach.jpg,keep.txt,pier-boardwalk55-deck.jpg,pier-nine56-lamp.jpg';
    check(`[feed] it's put into public/stream and dist/stream alike: the feed, its pictures (and only its own), with the old feed's picture gone and what isn't the feed's left alone; a folder that isn't there is passed over`, (await imgs(PUBLIC)) === wantImgs && (await imgs(DIST)) === wantImgs && (await fs.readFile(path.join(PUBLIC, 'feed.json'), 'utf8')) === (await fs.readFile(path.join(DIST, 'feed.json'), 'utf8')) && made.to.length === 2 && made.changed && !(await fs.stat(path.join(TMP, 'not-there')).catch(() => null)) && (await fs.readdir(DIST)).filter((f) => f.startsWith('.')).length === 0, J([await imgs(PUBLIC), await imgs(DIST), made.to]));
    const approved = JSON.parse(await fs.readFile(path.join(DIST, 'approved.json'), 'utf8'));
    check(`[feed] the approved ideas go with it, checked the same way: the one about a desk on the 17th floor doesn't`, approved.map((i) => i.id).join() === 'SF-01,SF-03' && !/desk|17th|201/.test(J(approved)), J(approved));
    const again = await refresh({ script: FEED_SCRIPT, staged: STAGED, to: [PUBLIC, DIST], args: feedArgs });
    check(`[feed] made again with nothing new, nothing on the stream changes`, again.ok && !again.changed && again.newest === made.newest, J(again));
  }
  {
    const good = { id: 'abc1234', time: iso(T0), text: 'Weather the Pier 7 deck', place: 'street', image: 'img/pier-deck.jpg', size: [640, 280], before: [1, 1, 300, 200], after: [320, 1, 300, 200] };
    const bad = {
      address: { ...good, id: 'abc1001', text: 'Match the glass at 211 Main' },
      upstairs: { ...good, id: 'abc1002', text: 'Match the 17th floor reception seating' },
      office: { ...good, id: 'abc1003', text: 'Fit the office corridor turn' },
      second: { ...good, id: 'abc1004', text: 'Lamp castings beside the reception desk' },
      building: { ...good, id: 'abc1005', text: 'Model the raised Spear canopy lip' },
      place: { ...good, id: 'abc1006', place: 'office' },
      escape: { ...good, id: 'abc1007', image: 'img/../../secret.jpg' },
      elsewhere: { ...good, id: 'abc1008', image: 'https://example.com/x.jpg' },
      named: { ...good, id: 'abc1009', image: 'img/spear-detail50-desk-before.jpg' },
      unmarked: { ...good, id: 'abc1010', before: null },
      undated: { ...good, id: 'abc1011', time: 'yesterday' },
      noId: { ...good, id: 'not an id' },
      notOne: 'a string',
      missing: { ...good, id: 'abc1012', image: 'img/gone.jpg' },
    };
    const [kept, left] = await vetFeed({ entries: [good, ...Object.values(bad)] }, { has: async (image) => image !== 'img/gone.jpg' });
    check(`[feed] the last check, build by build, before anything is put on the stream: of ${1 + Object.keys(bad).length} only the good one passes (an address, upstairs, a desk, the building's door, a picture that isn't a plain file beside it or isn't there)`, kept.length === 1 && kept[0].id === 'abc1234' && left.length === Object.keys(bad).length && left.every((l) => typeof l.why === 'string' && !/211|17th|reception|canopy/.test(l.why)), J(left));
    const [vetoed, why] = await vetFeed({ entries: [good] }, { ask: async () => ({ answers: { kind: { choice: 'address', confidence: 0.95 } } }) });
    const [unsure] = await vetFeed({ entries: [good] }, { ask: async () => ({ answers: { kind: { choice: 'address', confidence: 0.3 } } }) });
    check(`[feed] the model, when it's sure, takes a build away too; a feed that isn't one has nothing in it`, vetoed.length === 0 && why.length === 1 && unsure.length === 1 && (await vetFeed(null))[0].length === 0 && (await vetFeed({ entries: 'x' }))[0].length === 0, J(why));
    check(`[feed] approved ideas: only ones of the queue's own form whose words pass both checks`, J(vetApproved([{ id: 'SF-01', title: 'Sea lions on the Pier 39 floats' }, { id: 'SF-02', title: 'The office kitchen' }, { id: 'x', title: 'Fog' }, { id: 'SF-04' }, null, { id: 'SF-05', title: 'Fog', more: 'x' }])) === J([{ id: 'SF-01', title: 'Sea lions on the Pier 39 floats' }, { id: 'SF-05', title: 'Fog' }]) && vetApproved(null) === null);
  }
  {
    // When it can't be made, or nothing passes, what's on the stream stays.
    const before = await fs.readFile(path.join(DIST, 'feed.json'), 'utf8');
    const noScript = await refresh({ script: path.join(TMP, 'no-such-script.mjs'), staged: path.join(TMP, 'state/feed2'), to: [PUBLIC, DIST], args: feedArgs });
    const noRepo = await refresh({ script: FEED_SCRIPT, staged: path.join(TMP, 'state/feed3'), to: [PUBLIC, DIST], args: [`--repo=${path.join(TMP, 'nowhere')}`, '--branch=main', `--codex=${CODEX_DIR}`, `--queue=${QUEUE}`] });
    const none = await refresh({ script: FEED_SCRIPT, staged: path.join(TMP, 'state/feed4'), to: [PUBLIC, DIST], args: [`--repo=${REPO}`, '--branch=main', `--codex=${path.join(TMP, 'no-galleries')}`, `--queue=${QUEUE}`] });
    check(`[feed] if the feed can't be made (no script, no repo), or no build passes (no galleries), the feed on the stream is left as it is`, !noScript.ok && !noRepo.ok && !none.ok && /no build passed/.test(none.why) && (await fs.readFile(path.join(DIST, 'feed.json'), 'utf8')) === before && (await fs.readFile(path.join(PUBLIC, 'feed.json'), 'utf8')) === before && (await fs.stat(path.join(DIST, 'img/pier-nine56-lamp.jpg'))).isFile(), J([noScript.why, noRepo.why, none.why]));
  }

  // ---------------------------------------------------------------- the whole thing, once

  {
    const CLI = path.join(ROOT, 'scripts/stream-building-status.mjs');
    const sidebar = path.join(TMP, 'dist/stream/sidebar.json');
    await fs.writeFile(sidebar, SIDEBAR);
    const state = path.join(TMP, 'state');
    const args = ['--once', '--no-model', '--no-tmux', `--sidebar=${sidebar}`, `--feed-to=${PUBLIC},${DIST}`, `--state=${state}`, `--repo=${REPO}`, '--branch=main', `--codex=${CODEX_DIR}`, `--sessions=${SESSIONS}`, `--queue=${QUEUE}`];
    const run = (...more) => spawnSync(process.execPath, [CLI, ...args, ...more], { encoding: 'utf8', timeout: 120000 });
    // First without writing: nothing changes.
    const dry = run('--dry-run');
    check(`[cli] --once --dry-run says what it would write and writes nothing: not the settings, not its own notes`, dry.status === 0 && /building: "Pier 9 Embarcadero entrance" · Codex is building this right now/.test(dry.stdout) && /dry run/.test(dry.stdout) && (await fs.readFile(sidebar, 'utf8')) === SIDEBAR && !(await fs.stat(path.join(state, 'status.json')).catch(() => null)), dry.stdout.trim().split('\n').slice(-1)[0] + dry.stderr.slice(0, 200));
    const once = run();
    const text = await fs.readFile(sidebar, 'utf8');
    const now = JSON.parse(text);
    const was = JSON.parse(SIDEBAR);
    check(`[cli] --once, with Codex in the middle of a turn: "Building now" in the settings file is "Pier 9 Embarcadero entrance", "Codex is building this right now"`, once.status === 0 && now.building.label === 'Pier 9 Embarcadero entrance' && now.building.status === STATUS.active && /→ written/.test(once.stdout), once.stdout.trim().split('\n').slice(-1)[0] + once.stderr.slice(0, 200));
    check(`[cli] and nothing else in the file is different: the support card and the notice are the same text, to the letter`, J(now.support) === J(was.support) && now.notice === was.notice && text === patch(SIDEBAR, { label: now.building.label, status: now.building.status }) && text.slice(0, text.indexOf('"building"')) === SIDEBAR.slice(0, SIDEBAR.indexOf('"building"')) && readSidebar(now).building.label === 'Pier 9 Embarcadero entrance', text.slice(-160));
    const feed = JSON.parse(await fs.readFile(path.join(DIST, 'feed.json'), 'utf8'));
    check(`[cli] the same run makes "Recently changed" again and says so`, /feed: 4 builds, newest /.test(once.stdout) && J(feed.entries.map((e) => e.text)) === J(WANT), once.stdout.trim().split('\n')[0]);
    const report = await fs.readFile(path.join(state, 'status.json'), 'utf8');
    const everything = once.stdout + once.stderr + dry.stdout + report + text + J(feed);
    check(`[cli] nothing Codex wrote is in what it prints, in its own notes, or in what it put on the stream: not the address, not the office, not a word of the private line`, !everything.includes(SECRET) && !/201 Spear|17th|walkthrough|conference|reception desk/i.test(everything) && JSON.parse(report).label === 'Pier 9 Embarcadero entrance' && JSON.parse(report).feed.ok && JSON.parse(report).sources.session === 'a turn under way', report.slice(0, 200));
    const health = spawnSync(process.execPath, [CLI, '--health', `--state=${state}`], { encoding: 'utf8' });
    const noHealth = spawnSync(process.execPath, [CLI, '--health', `--state=${path.join(TMP, 'no-state')}`], { encoding: 'utf8' });
    check(`[cli] --health says whether it's keeping up (it is, having just looked; with no report there's nothing to go on)`, health.status === 0 && /keeping up: "Pier 9 Embarcadero entrance"/.test(health.stdout) && /4 builds/.test(health.stdout) && noHealth.status === 1, health.stdout.trim() + ' | ' + noHealth.stdout.trim());
    // The host takes over by hand: it's left alone.
    const byHand = SIDEBAR.replace('"building": { ', '"building": { "auto": false, ');
    await fs.writeFile(sidebar, byHand);
    const hands = run();
    check(`[cli] with "auto": false in "building" (the host is writing it by hand), the file is left exactly as it is`, hands.status === 0 && (await fs.readFile(sidebar, 'utf8')) === byHand && /→ left/.test(hands.stdout), hands.stdout.trim().split('\n').slice(-1)[0]);
    // Codex goes upstairs: a turn that names nothing public, over a log whose newest commit is of the office.
    await fs.writeFile(sidebar, SIDEBAR);
    await fs.writeFile(path.join(REPO, 'src/world/Office.js'), '// again\n');
    git(['add', '-A']);
    git(['commit', '-q', '-m', `Match the 17th floor reception desk to the walkthrough at 201 Spear St ${SECRET}`], Date.now() - 30e3);
    await fs.writeFile(path.join(SESSIONS, '2026/12/13/rollout-ours.jsonl'), [event(Date.now() - 60 * MIN, 'session_meta', { cwd: CODEX_DIR }), event(Date.now() - 2 * MIN, 'event_msg', { type: 'task_started' }), says(Date.now() - 1 * MIN, 'commentary', `Matching the reception desk on the 17th floor of 201 Spear St (${SECRET}).`), ''].join('\n'));
    const up = run('--no-feed');
    const upNow = JSON.parse(await fs.readFile(sidebar, 'utf8'));
    check(`[cli] when what Codex is doing is upstairs, the panel says where it last built on the street, and not a word of the office: "${upNow.building.label}"`, up.status === 0 && upNow.building.label === 'Pier 9 Embarcadero entrance' && upNow.building.status === STATUS.active && !(up.stdout + up.stderr + J(upNow)).includes(SECRET) && !/17th|reception|201/.test(up.stdout + J(upNow)), up.stdout.trim());
    const missing = spawnSync(process.execPath, [CLI, ...args.map((a) => (a.startsWith('--sidebar=') ? `--sidebar=${path.join(TMP, 'none/sidebar.json')}` : a)), '--no-feed'], { encoding: 'utf8', timeout: 60000 });
    check(`[cli] with no settings file to write to, it says so and makes none`, missing.status === 0 && /→ missing/.test(missing.stdout) && !(await fs.stat(path.join(TMP, 'none')).catch(() => null)), missing.stdout.trim());
  }

  // The agent that keeps it running, and the script that looks after the agents.
  {
    const plist = await fs.readFile(path.join(ROOT, 'scripts/launchd/com.mattmiller.sf-stream.building-status.plist'), 'utf8');
    const stack = await fs.readFile(path.join(ROOT, 'scripts/stream-stack.sh'), 'utf8');
    const lint = spawnSync('/usr/bin/plutil', ['-lint', path.join(ROOT, 'scripts/launchd/com.mattmiller.sf-stream.building-status.plist')], { encoding: 'utf8' });
    check(`[cli] launchd keeps it running (its agent runs the script, starts at login, is started again if it stops), and scripts/stream-stack.sh installs it with the other pieces and reports on it`, lint.status === 0 && /<string>com\.mattmiller\.sf-stream\.building-status<\/string>/.test(plist) && /scripts\/stream-building-status\.mjs<\/string>/.test(plist) && /<key>KeepAlive<\/key><true\/>/.test(plist) && /<key>RunAtLoad<\/key><true\/>/.test(plist) && /echo "jev chat preview building-status"/.test(stack) && /stream-building-status\.mjs" --health/.test(stack), lint.stdout.trim());
  }
} finally {
  await fs.rm(TMP, { recursive: true, force: true });
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
