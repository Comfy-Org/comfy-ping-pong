/**
 * What the stream's overlay says of the city it's walking (cities/index.js), where that isn't San
 * Francisco: which folder under /stream/ its own files are in, its words, its suggestions for chat.
 *
 * San Francisco's files are /stream/feed.json, /stream/approved.json, /stream/sidebar.json and
 * /stream/maintenance.json, as they always were. Another city's are beside them, in /stream/<city>/
 * (public/stream/norfolk/), so that neither city's "Recently changed" or "Building now" is ever the
 * other's. What the chat service writes (/stream/ideas.json, /stream/vote.json) is the same path in every
 * city: each city's stream is served from its own copy of the game.
 *
 * Nothing here needs a browser but the city's own address (?city=).
 */
import { norfolkFlow } from '../cities/norfolk/DataFlow.js';
import { agentLabel, legacyLabel } from './AgentLabel.js';
import { liveSources, newSidebar } from './LiveSources.js';
import { city } from '../cities/index.js';
import { BRB_WORDS } from './Maintenance.js';
import { PROMPT_BANK } from './Prompts.js';

/** Norfolk's suggestions for chat, for downtown round Scope Plaza: things that come and go, each an asking that starts with "add". */
export const NORFOLK_PROMPT_BANK = Object.freeze({
  details: [
    { say: 'add joggers on Scope Plaza', has: ['jogger', 'scope plaza'] },
    { say: 'add seagulls on Scope Plaza', has: ['seagull', 'scope plaza'] },
    { say: 'add a food truck on Monticello Avenue', has: ['food cart', 'monticello avenue'] },
    { say: 'add a busker outside Chrysler Hall', has: ['street musician', 'chrysler hall'] },
    { say: 'add pigeons on Scope Plaza', has: ['pigeon', 'scope plaza'] },
    { say: 'add cyclists on Brambleton Avenue', has: ['cyclist', 'brambleton avenue'] },
    { say: 'add a dog in MacArthur Green', has: ['dog', 'macarthur green'] },
    { say: 'add clouds over Scope Plaza', has: ['cloud', 'scope plaza'] },
    { say: 'add a coffee cart on Saint Pauls Boulevard', has: ['food cart', 'saint pauls boulevard'] },
    { say: 'add pedestrians on Granby Street', has: ['pedestrian', 'granby street'] },
    { say: 'add a kite over Scope Plaza', has: ['kite', 'scope plaza'] },
    { say: 'add puddles on Scope Plaza', has: ['puddle', 'scope plaza'] },
    { say: 'add balloons on Scope Plaza', has: ['balloon', 'scope plaza'] },
    { say: 'add a streetcar on Monticello Avenue', has: ['streetcar', 'monticello avenue'] },
    { say: 'add dogs on Charlotte Street', has: ['dog', 'charlotte street'] },
    { say: 'add umbrellas outside Chrysler Hall', has: ['umbrella', 'chrysler hall'] },
  ],
  abilities: PROMPT_BANK.abilities,
});

/** Norfolk's update screen ("Updating Norfolk. Be right back."), when it's turned on. */
export const NORFOLK_BRB_WORDS = Object.freeze({
  kicker: 'Downtown Norfolk, rebuilt live by AI',
  headline: 'Updating Norfolk',
  sub: 'Be right back',
  detail: 'A bigger update to downtown Norfolk is going in.',
  status: Object.freeze([
    'Polishing the Scope Arena dome',
    'Lining up the piers of Chrysler Hall',
    'Teaching the avatar new moves',
    'Sweeping Scope Plaza',
    'Counting seagulls over the arena',
    'Checking Monticello Avenue sidewalks',
    'Evening out the paving on Charlotte Street',
    'Letting the evening light in',
    'Tidying MacArthur Green',
  ]),
});

const CITIES = {
  norfolk: {
    folder: 'norfolk',
    sources: liveSources,
    flow: norfolkFlow,
    flowKey: 'stream-data-flow:norfolk',
    sidebarKey: 'stream-smooth-sidebar:norfolk',
    short: 'Norfolk',
    idle: 'Laying out downtown Norfolk',
    prompts: NORFOLK_PROMPT_BANK,
    brb: NORFOLK_BRB_WORDS,
  },
};

const own = CITIES[city.id] ?? null;
const streaming = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('stream');
const updated = own?.sources && streaming && newSidebar(window);

export const CITY_STREAM = Object.freeze({
  id: city.id,
  // A separate launch decision. A profile can already have credits but still
  // be in the middle of a broadcast when the new rendering path arrives.
  smooth: !own?.sidebarKey || !streaming || newSidebar(window, own.sidebarKey),
  flow: own?.flow && streaming && newSidebar(window, own.flowKey) ? own.flow : null,
  sources: updated ? own.sources : null,
  words: updated ? agentLabel : own ? legacyLabel : null,
  /** '/stream/' for San Francisco, '/stream/<city>/' for another. */
  dir: own ? '/stream/' + own.folder + '/' : '/stream/',
  short: own?.short ?? 'SF',
  /** What "Building now" says before anything's building, when the settings file doesn't say. */
  idle: own?.idle ?? 'Refining SF waterfront details',
  prompts: own?.prompts ?? PROMPT_BANK,
  brb: own?.brb ?? BRB_WORDS,
});

/** One of the stream's own files, in this city's folder: streamFile('feed.json'). */
export const streamFile = (name) => CITY_STREAM.dir + name;
