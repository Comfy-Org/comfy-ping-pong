#!/usr/bin/env node
// Update a city's scene-levels.json from recent git commits.
// Usage:
//   node scripts/update-scene-levels.mjs --city=sf [--dry-run] [--summary]
//   node scripts/update-scene-levels.mjs --city=norfolk [--dry-run] [--summary]
//
// Reads the ledger, walks commits on the city's scene branch since
// lastSyncedCommit (or updatedAt), matches them to tracked items, and
// promotes levels conservatively. Never lowers a level. Never edits scene source.
// Repeated runs are idempotent once lastSyncedCommit is the branch tip.

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const HOME = os.homedir();

const CITIES = {
  sf: {
    ledger: path.join(HOME, "Documents/Comfy/comfy-ping-pong-duo-touch/var/queue/scene-levels.json"),
    repo: path.join(HOME, "Documents/Comfy/comfy-ping-pong"),
    branch: "feat/mocap-walk",
    srcPrefix: "src/world/",
  },
  norfolk: {
    ledger: path.join(HOME, "Documents/Comfy/comfy-ping-pong-norfolk/var/norfolk-queue/scene-levels.json"),
    repo: path.join(HOME, "Documents/Comfy/comfy-ping-pong-norfolk"),
    branch: "feat/norfolk-city",
    srcPrefix: "src/cities/norfolk/",
  },
};

// Message aliases. Pier numbers use boundaries so "Pier 1" does not match "Pier 14".
const ALIASES = {
  sf: {
    "ferry-building": [/\bferry building\b/i],
    "harry-bridges-plaza": [/\bharry bridges\b/i],
    "pier-1": [/\bpier 1\b/i, /\bpier one\b/i],
    "agriculture-building": [/\bagriculture building\b/i],
    "pier-3": [/\bpier 3\b/i, /\bpier three\b/i],
    "pier-5": [/\bpier 5\b/i, /\bpier five\b/i],
    "pier-7": [/\bpier 7\b/i, /\bpier seven\b/i],
    "pier-9": [/\bpier 9\b/i, /\bpier nine\b/i],
    "pier-14": [/\bpier 14\b/i],
    "exploratorium-pier-15": [/\bpier 15\b/i, /\bexploratorium\b/i],
    "pier-17": [/\bpier 17\b/i],
    "pier-19": [/\bpier 19\b/i],
    "pier-23": [/\bpier 23\b/i],
    "pier-27": [/\bpier 27\b/i, /\bcruise terminal\b/i],
    "pier-29": [/\bpier 29\b/i],
    "pier-31": [/\bpier 31\b/i],
    "pier-33-alcatraz-landing": [/\bpier 33\b/i, /\balcatraz landing\b/i],
    "pier-35": [/\bpier 35\b/i],
    "pier-39": [/\bpier 39\b/i],
    "pier-41": [/\bpier 41\b/i],
    "pier-43": [/\bpier 43\b/i, /\bfranciscan\b/i],
    "aquarium-of-the-bay": [/\baquarium\b/i],
    broadway: [/\bbroadway\b/i],
    "rincon-park": [/\brincon\b/i, /\bcupid/i],
    "bocce-courts": [/\bbocce\b/i],
    "embarcadero-promenade": [/\bembarcadero promenade\b/i, /\bpromenade paving\b/i],
    "spear-street": [/\bspear\b/i],
    "howard-street": [/\bhoward\b/i],
    "steuart-street": [/\bsteuart\b/i, /\bgriffon\b/i, /\bharbor court\b/i, /\bbayside\b/i],
    "waterfront-sidewalks": [/\bwaterfront sidewalks?\b/i],
    vehicles: [/\bvehicle system\b/i, /\bambient (?:moving )?vehicles?\b/i, /\bdriving mechanics\b/i, /\broad[- ]loops?\b/i],
  },
  norfolk: {
    "scope-arena": [/\bscope arena\b/i, /\barena(?:'s|’s)? (?:dome|flying|concrete|gallery)/i],
    "chrysler-hall": [/\bchrysler hall\b/i],
    "scope-plaza": [/\bscope plaza\b/i, /\bscope pool\b/i],
    "downtown-norfolk-roofline": [/\bdowntown (?:norfolk )?roofline\b/i, /\bmacarthur concourse\b/i],
    "macarthur-green": [/\bmacarthur green\b/i],
    "macarthur-memorial": [/\bmacarthur memorial\b/i],
    "granby-street": [/\bgranby\b/i],
    "saint-pauls-blvd": [/\bsaint pauls\b/i, /\bst\.? pauls\b/i],
    "brambleton-ave": [/\bbrambleton\b/i],
    "monticello-ave": [/\bmonticello\b/i],
    "boush-street": [/\bboush\b/i, /\bwainwright\b/i],
    "charlotte-street": [/\bcharlotte\b/i],
    "market-street": [/\bmarket street\b/i],
    "freemason-district": [/\bfreemason\b/i],
    "waterside-granby-south": [/\bwaterside\b/i, /\broper\b/i],
    "bank-street": [/\bbank street\b/i],
    "transit-center": [/\btransit center\b/i, /\bbus terminal\b/i],
    "young-terrace": [/\byoung terrace\b/i],
    rotunda: [/\brotunda\b/i],
    "west-edge-corridor": [/\bwest[- ]edge\b/i],
    "west-edge-sidewalks": [/\bwest[- ]edge sidewalks?\b/i],
    "north-edge-blocks": [/\bnorth[- ]edge blocks?\b/i],
    "north-edge-sidewalks": [/\bnorth[- ]edge sidewalks?\b/i],
    "east-edge-blocks": [/\beast[- ]edge blocks?\b/i],
    "east-edge-sidewalks": [/\beast[- ]edge sidewalks?\b/i],
    "south-edge-blocks": [/\bsouth[- ]edge blocks?\b/i],
    "south-edge-sidewalks": [/\bsouth[- ]edge sidewalks?\b/i, /\bvirginia beach boulevard\b/i],
    "surface-parking-lots": [/\bsurface (?:parking )?lots?\b/i, /\bparking lots?\b/i],
    "town-point-park": [/\btown point park\b/i],
    "nauticus-wisconsin": [/\bnauticus\b/i, /\bwisconsin\b/i],
    vehicles: [/\bvehicle system\b/i, /\bambient (?:moving )?vehicles?\b/i, /\bdriving mechanics\b/i, /\broad[- ]loops?\b/i],
  },
};

// Files touched by many items. A file-only match on these is not enough.
const SHARED = new Set([
  "Ground.js",
  "Boulevards.js",
  "materials.js",
  "plan.js",
  "src/cities/norfolk/Ground.js",
  "src/cities/norfolk/Boulevards.js",
  "src/cities/norfolk/materials.js",
  "src/world/PierBulkhead.js",
  "src/world/PierTwentyNine.js",
  "src/world/PierTransitSheds.js",
  "src/world/EmbarcaderoRailing.js",
  "src/world/MarketApproach.js",
  "src/world/EmbarcaderoApproach.js",
  "src/world/BayObservatory.js",
]);

const EXPLICIT_L3 = /\b(?:drill[- ]?down|hero refinement|photo[- ]matched|level\s*3|\bL3\b)\b/i;
const FINE_DETAIL = /\b(?:hardware|door pulls?|gate guides?|contact shade|contact shadows?|fittings?)\b/i;
const INITIAL_BUILD = /\b(?:block(?:ed)? in|massing|initial build|first pass|extrud)/i;
const REFINE = /\b(?:facade|façade|detail|material|rebuild|reshape|refine|fit|model|open|step|recess)/i;
const NON_SCENE = /^(?:chat|stream|chore|docs|test)\b/i;
const VEHICLE_SHIPPED = /\b(?:vehicle system|ambient (?:moving )?(?:vehicles?|traffic)|driving mechanics|road[- ]loops?)\b/i;

function parseArgs(argv) {
  const out = { city: null, dryRun: false, summary: false };
  for (const a of argv) {
    if (a === "--dry-run") out.dryRun = true;
    else if (a === "--summary") out.summary = true;
    else if (a.startsWith("--city=")) out.city = a.slice("--city=".length);
    else if (a === "--help" || a === "-h") out.help = true;
    else throw new Error("Unknown argument: " + a);
  }
  return out;
}

function git(repo, args) {
  return execFileSync("git", ["-C", repo, ...args], { encoding: "utf8", maxBuffer: 20 * 1024 * 1024 });
}

function branchTip(repo, branch) {
  return git(repo, ["rev-parse", branch]).trim();
}

function isAncestor(repo, maybeAncestor, tip) {
  try {
    git(repo, ["merge-base", "--is-ancestor", maybeAncestor, tip]);
    return true;
  } catch {
    return false;
  }
}

function listCommits(cfg, ledger, tip) {
  const fmt = "%H%x1f%h%x1f%cI%x1f%s";
  let raw = "";
  const synced = ledger.lastSyncedCommit;
  if (synced && isAncestor(cfg.repo, synced, tip)) {
    if (git(cfg.repo, ["rev-parse", synced]).trim() === tip) return [];
    raw = git(cfg.repo, ["log", "--reverse", "--no-merges", "--format=" + fmt, synced + ".." + tip]);
  } else {
    const since = ledger.updatedAt;
    if (!since) throw new Error("Ledger has neither lastSyncedCommit nor updatedAt");
    raw = git(cfg.repo, ["log", "--reverse", "--no-merges", "--format=" + fmt, "--since=" + since, tip]);
  }
  const commits = [];
  for (const line of raw.split("\n")) {
    if (!line.trim()) continue;
    const [full, short, at, subject] = line.split("\x1f");
    const files = git(cfg.repo, ["show", "--name-only", "--pretty=format:", full])
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    commits.push({ full, short, at, subject, files });
  }
  return commits;
}

function globToRegExp(glob) {
  const esc = glob.replace(/[.+^$()|[\]\\]/g, "\\$&").replace(/\*/g, ".*");
  return new RegExp("^" + esc + "$");
}

function normalizeLedgerFile(city, file) {
  if (city === "sf") return file;
  if (file.startsWith("src/")) return file;
  return "src/cities/norfolk/" + file;
}

function fileMatches(changed, pattern) {
  if (pattern.includes("*")) return globToRegExp(pattern).test(changed);
  if (changed === pattern) return true;
  // Directory prefix, e.g. src/vehicles
  if (changed.startsWith(pattern.replace(/\/$/, "") + "/")) return true;
  return false;
}

function isShared(changed) {
  if (SHARED.has(changed)) return true;
  const base = changed.split("/").pop();
  return SHARED.has(base);
}

function stripViewpoints(subject) {
  return subject
    .replace(/\b(?:seen |viewed )?from (?:the )?pier \d+\b/gi, " ")
    .replace(/\bfacing the pier\b/gi, " ");
}

function messageHits(city, subject, items) {
  const text = stripViewpoints(subject);
  const hits = [];
  const table = ALIASES[city] || {};
  for (const item of items) {
    const pats = table[item.id] || [];
    if (pats.some((re) => re.test(text))) hits.push(item.id);
  }
  return hits;
}

function fileHits(city, files, items) {
  const hits = new Set();
  for (const item of items) {
    const patterns = (item.files || []).map((f) => normalizeLedgerFile(city, f));
    if (item.id === "vehicles") patterns.push("src/vehicles");
    for (const changed of files) {
      if (isShared(changed) && item.id !== "vehicles") continue;
      if (patterns.some((p) => fileMatches(changed, p))) hits.add(item.id);
    }
  }
  return [...hits];
}

function vehiclesShipped(commit) {
  if (commit.files.some((f) => f === "src/vehicles" || f.startsWith("src/vehicles/"))) return true;
  if (VEHICLE_SHIPPED.test(commit.subject) && commit.files.some((f) => /vehicle|traffic|cars\.js/i.test(f))) return true;
  return false;
}

function matchCommit(city, commit, items) {
  if (NON_SCENE.test(commit.subject)) return [];
  const sceneFiles = commit.files.filter((f) => f.startsWith("src/"));
  if (sceneFiles.length === 0 && !vehiclesShipped(commit)) return [];

  const msg = messageHits(city, commit.subject, items);
  const fil = fileHits(city, commit.files, items);
  let ids;
  if (msg.length && fil.length) {
    const inter = msg.filter((id) => fil.includes(id));
    ids = inter.length ? [...new Set([...inter, ...msg.filter((id) => !fil.includes(id) && id !== "vehicles")])] : msg;
    // If the message named places and files point elsewhere, trust the message
    // when the file hit is a known shared neighbour (Pier 35 edited PierTwentyNine).
    if (!inter.length) ids = msg;
  } else if (msg.length) {
    ids = msg;
  } else {
    ids = fil;
  }

  ids = ids.filter((id) => {
    const item = items.find((it) => it.id === id);
    if (!item) return false;
    if (item.zone === "out-of-border") return false;
    if (id === "vehicles" && !vehiclesShipped(commit)) return false;
    return true;
  });
  return [...new Set(ids)];
}

function ensureVehicles(ledger, city) {
  if (ledger.items.some((it) => it.id === "vehicles")) return false;
  const item = {
    id: "vehicles",
    name: "Ambient moving vehicles and traffic",
    category: "vehicles",
    level: 0,
    role: "floor-raiser",
    owner: null,
    files: ["src/vehicles"],
    notes: "L0 until the reusable ambient vehicle pass ships. Parked cars and moored boats do not count.",
  };
  if (city === "norfolk") item.zone = "all";
  // Keep zone next to owner if norfolk items use that order.
  if (city === "norfolk") {
    const ordered = {
      id: item.id,
      name: item.name,
      category: item.category,
      level: item.level,
      role: item.role,
      owner: item.owner,
      zone: "all",
      files: item.files,
      notes: item.notes,
    };
    ledger.items.push(ordered);
  } else {
    ledger.items.push(item);
  }
  return true;
}

function record(item, commit, from, to) {
  item.lastCommit = commit.short;
  if (!Array.isArray(item.history)) item.history = [];
  if (item.history.some((h) => h.commit === commit.short || h.commit === commit.full)) return;
  item.history.push({
    commit: commit.short,
    message: commit.subject,
    at: commit.at,
    from,
    to,
  });
}

function promote(item, commit) {
  const from = Number(item.level) || 0;
  let to = from;
  if (from >= 3) return from;
  if (item.id === "vehicles") {
    if (from === 0 && vehiclesShipped(commit)) to = 1;
    else if (from === 1 && REFINE.test(commit.subject)) to = 2;
    else if (from === 2 && EXPLICIT_L3.test(commit.subject)) to = 3;
    return Math.min(3, Math.max(from, to));
  }
  if (from === 0) {
    to = 1;
  } else if (from === 1) {
    // A landed scene pass on an L1 item is at least a facade/detail refinement.
    to = 2;
  } else if (from === 2) {
    if (EXPLICIT_L3.test(commit.subject)) {
      to = 3;
    } else {
      const prior = Array.isArray(item.history) ? item.history.filter((h) => h.from === 2 && FINE_DETAIL.test(h.message || "")) : [];
      const fineNow = FINE_DETAIL.test(commit.subject) ? 1 : 0;
      // Multiple fine-detail passes after L2, not ordinary rebuilds.
      if (prior.length + fineNow >= 4) to = 3;
    }
  }
  if (to < from) to = from;
  return Math.min(3, to);
}

function inBorder(item) {
  return item.zone !== "out-of-border";
}

function summarize(ledger) {
  const items = ledger.items || [];
  const inside = items.filter(inBorder);
  const outside = items.filter((it) => !inBorder(it));
  const counts = { 0: 0, 1: 0, 2: 0, 3: 0 };
  for (const it of inside) counts[it.level] = (counts[it.level] || 0) + 1;
  const below = inside.filter((it) => Number(it.level) < 2);
  const ring1 = inside.length > 0 && below.length === 0;
  const outCounts = { 0: 0, 1: 0, 2: 0, 3: 0 };
  for (const it of outside) outCounts[it.level] = (outCounts[it.level] || 0) + 1;
  const lines = [];
  lines.push(ledger.city + " scene levels");
  lines.push("total items: " + items.length);
  lines.push("in-border: " + inside.length + "  L0=" + counts[0] + " L1=" + counts[1] + " L2=" + counts[2] + " L3=" + counts[3]);
  lines.push("out-of-border: " + outside.length + (outside.length ? "  L0=" + outCounts[0] + " L1=" + outCounts[1] + " L2=" + outCounts[2] + " L3=" + outCounts[3] : ""));
  lines.push("remaining <L2 in-border: " + (below.length ? below.map((it) => it.id + " (L" + it.level + ")").join(", ") : "none"));
  lines.push("Ring 1 100% >= L2: " + (ring1 ? "yes" : "no"));
  if (ledger.lastSyncedCommit) lines.push("lastSyncedCommit: " + ledger.lastSyncedCommit.slice(0, 7));
  if (ledger.updatedAt) lines.push("updatedAt: " + ledger.updatedAt);
  return lines.join("\n");
}

function nowEat() {
  const d = new Date();
  const eat = new Date(d.getTime() + 3 * 3600 * 1000);
  const iso = eat.toISOString().replace(/\.\d{3}Z$/, "");
  return iso + "+03:00";
}

function atomicWrite(file, data) {
  const dir = path.dirname(file);
  const tmp = path.join(dir, "." + path.basename(file) + "." + process.pid + ".tmp");
  fs.writeFileSync(tmp, data);
  fs.renameSync(tmp, file);
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || !args.city || !CITIES[args.city]) {
    console.error("Usage: node scripts/update-scene-levels.mjs --city=sf|norfolk [--dry-run] [--summary]");
    process.exit(args.help ? 0 : 1);
  }
  const cfg = CITIES[args.city];
  const original = fs.readFileSync(cfg.ledger, "utf8");
  const ledger = JSON.parse(original);
  const tip = branchTip(cfg.repo, cfg.branch);
  const addedVehicles = ensureVehicles(ledger, args.city);
  const commits = listCommits(cfg, ledger, tip);

  const changes = [];
  for (const commit of commits) {
    const ids = matchCommit(args.city, commit, ledger.items);
    for (const id of ids) {
      const item = ledger.items.find((it) => it.id === id);
      const from = Number(item.level) || 0;
      const to = promote(item, commit);
      record(item, commit, from, to);
      if (to > from) {
        item.level = to;
        changes.push({ id, from, to, commit: commit.short, message: commit.subject });
      } else {
        changes.push({ id, from, to: from, commit: commit.short, message: commit.subject, held: true });
      }
    }
  }

  const alreadySynced = ledger.lastSyncedCommit === tip;
  ledger.lastSyncedCommit = tip;
  const nextBody = JSON.stringify(ledger, null, 2) + "\n";
  const contentChanged = nextBody !== original;
  if (contentChanged) ledger.updatedAt = nowEat();
  const finalBody = JSON.stringify(ledger, null, 2) + "\n";

  if (!args.summary) {
    console.log((args.dryRun ? "dry-run " : "") + args.city + ": " + commits.length + " new commit(s) on " + cfg.branch + " @ " + tip.slice(0, 7));
    if (addedVehicles) console.log("added vehicles item at L0");
    const promoted = changes.filter((c) => c.to > c.from);
    if (!promoted.length) console.log("no level promotions");
    for (const c of promoted) console.log("promoted " + c.id + " L" + c.from + "->L" + c.to + " " + c.commit + " " + c.message);
    const touched = [...new Set(changes.map((c) => c.id))];
    if (touched.length) console.log("matched items: " + touched.join(", "));
    const unmatched = commits.filter((c) => matchCommit(args.city, c, ledger.items).length === 0);
    if (unmatched.length) {
      console.log("unmatched commits: " + unmatched.length);
      for (const c of unmatched) console.log("  " + c.short + " " + c.subject);
    }
    if (args.dryRun) console.log(contentChanged || !alreadySynced ? "would write ledger" : "ledger already current");
    else if (contentChanged || finalBody !== original) console.log("wrote " + cfg.ledger);
    else console.log("ledger unchanged");
  }

  if (!args.dryRun && finalBody !== original) atomicWrite(cfg.ledger, finalBody);

  if (args.summary) console.log(summarize(ledger));
}

main();
