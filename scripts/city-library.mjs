// Offline only. Git operations target the canonical repository, never the game.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, realpathSync,
  renameSync, rmdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const game = fileURLToPath(new URL('../', import.meta.url));
const library = join(homedir(), 'Documents', 'Comfy', 'city-library');
const lockFile = join(game, 'city-library.lock.json');
const roots = ['scripts/shared', 'src/characters', 'src/cities/shared', 'src/vehicles'];

// Match identifiers in paths, code, data and comments. Plain walnut is a wood finish.
const privateNames = [
  /(?:^|[^a-z0-9])wc[-_](?:weather|radar|air|outages|iss|rail|quakes|transit|scene|sky|buses|bus-schedule)\b/i,
  /walnut[\s_./-]*creek|diablo|county[\s_-]*connection|contra[\s_-]*costa/i,
  /(?:^|[^a-z0-9])(?:KCCR|WCRK|WALN|C40(?:[-_][12])?|BART|Concord|Lafayette)(?![a-z0-9])|MTR\/98,108/i,
  /\b(?:pleasant[\s_-]*hill|ygnacio|broadway[\s_-]*plaza|shadelands|larkey|heather[\s_-]*farm)\b/i,
  /\b(?:north|south|[ns]\.?)?[\s_-]*(?:main|california|locust|bonanza|cypress|botelho|olympic|civic|broadway|alpine|pine|trinity|lacassie|mountain view|giammona|duncan|lincoln|alma|newell|arroyo|tice valley|park side|riviera|cole|lesher|mt\.? pisgah|maria|las lomas)[\s_-]*(?:st(?:reet)?|ave(?:nue)?|blvd|boulevard|rd|road|dr(?:ive)?|ln|lane|way|ct|court|pl(?:ace)?|pkwy|parkway)\b/i,
];

function scan(path, bytes) {
  const text = path + '\n' + bytes.toString('utf8');
  if (privateNames.some(pattern => pattern.test(text))) throw Error('Privacy scan failed in ' + path);
}

function git(...args) {
  const env = { ...process.env };
  for (const key of Object.keys(env)) if (key.startsWith('GIT_')) delete env[key];
  return execFileSync('git', ['-C', library, ...args], { encoding: 'utf8', env }).trimEnd();
}

function version() {
  const value = Number(readFileSync(join(library, 'VERSION'), 'utf8'));
  if (!Number.isSafeInteger(value) || value < 1) throw Error('Invalid canonical VERSION');
  return value;
}

// Only walk these roots. Never use a path supplied by a lock file for I/O.
function inventory(base, verify = true) {
  const files = new Map();
  function visit(path) {
    const full = join(base, path);
    const stat = lstatSync(full, { throwIfNoEntry: false });
    if (!stat) return;
    if (stat.isDirectory()) {
      for (const name of readdirSync(full).sort()) visit(path + '/' + name);
    } else if (stat.isFile() && !roots.includes(path)) {
      const bytes = readFileSync(full);
      if (verify) scan(path, bytes);
      files.set(path, { bytes, hash: createHash('sha256').update(bytes).digest('hex') });
    } else throw Error('Expected regular library files and directories at ' + path);
  }
  for (const root of roots) {
    for (let parent = dirname(root); parent !== '.'; parent = dirname(parent)) {
      if (lstatSync(join(base, parent), { throwIfNoEntry: false })?.isSymbolicLink()) throw Error('Linked parent ' + parent);
    }
    visit(root);
  }
  return files;
}

function readLock() {
  const lock = JSON.parse(readFileSync(lockFile, 'utf8'));
  if (!Number.isSafeInteger(lock.version) || lock.version < 1 || !/^[a-f0-9]{40}$/.test(lock.commit) ||
      !lock.files || Array.isArray(lock.files) || typeof lock.files !== 'object' ||
      !Object.values(lock.files).every(hash => /^[a-f0-9]{64}$/.test(hash))) throw Error('Invalid city-library.lock.json');
  return lock;
}

function changed(lock, files) {
  return [...new Set([...Object.keys(lock.files), ...files.keys()])]
    .filter(path => files.get(path)?.hash !== lock.files[path]);
}

function writeLock(files) {
  const lock = { version: version(), commit: git('rev-parse', 'HEAD'),
    files: Object.fromEntries([...files].map(([path, file]) => [path, file.hash])) };
  const temp = lockFile + '.' + process.pid;
  writeFileSync(temp, JSON.stringify(lock, null, 2) + '\n', { flag: 'wx' });
  renameSync(temp, lockFile);
  console.log('Locked version', lock.version, lock.commit, files.size, 'files');
}

function copy(base, previous, next) {
  for (const path of previous.keys()) if (!next.has(path)) unlinkSync(join(base, path));
  for (const [path, file] of next) {
    if (previous.get(path)?.hash === file.hash) continue;
    const target = join(base, path);
    mkdirSync(dirname(target), { recursive: true });
    const temp = target + '.' + process.pid;
    writeFileSync(temp, file.bytes, { flag: 'wx' });
    renameSync(temp, target);
  }
}

function sync(command, force) {
  if (realpathSync(library) !== git('rev-parse', '--show-toplevel') || git('branch', '--show-current') !== 'main' || git('remote')) {
    throw Error('Expected the standalone local library on main with no remotes');
  }
  const guard = join(library, '.git', 'city-sync');
  mkdirSync(guard);
  try {
    if (git('status', '--porcelain', '--untracked-files=all') ||
        git('ls-files', '--others', '--', ...roots)) throw Error('Canonical library has uncommitted files');
    const canonical = inventory(library);
    const local = inventory(game, command === 'push-local');
    const lock = existsSync(lockFile) ? readLock() : { files: {} };
    if (command === 'pull') {
      const conflicts = changed(lock, local).filter(path => local.get(path)?.hash !== canonical.get(path)?.hash);
      if (conflicts.length && !force) throw Error('Unmerged local edits (use --force to replace): ' + conflicts.join(', '));
      copy(game, local, canonical);
      writeLock(canonical);
    } else {
      if (lock.commit !== git('rev-parse', 'HEAD') || lock.version !== version() || changed(lock, canonical).length) {
        throw Error('Canonical library changed. Merge its changes into the vendored copy first.');
      }
      if (!changed(lock, local).length) return console.log('Library already current');
      copy(library, canonical, local);
      const next = version() + 1;
      writeFileSync(join(library, 'VERSION'), next + '\n');
      git('add', '-f', '-A', '--', 'VERSION', ...roots);
      git('commit', '-m', 'Update shared city library to version ' + next);
      writeLock(local);
    }
  } finally {
    rmdirSync(guard);
  }
}

try {
  const [command, option, ...rest] = process.argv.slice(2);
  if (!['check', 'pull', 'push-local'].includes(command) || rest.length ||
      (option !== undefined && !(command === 'pull' && option === '--force'))) {
    throw Error('Usage: node scripts/city-library.mjs check | pull [--force] | push-local');
  }
  if (command === 'check') {
    const local = inventory(game);
    const lock = readLock();
    const drift = changed(lock, local);
    if (drift.length) throw Error('Library drift: ' + drift.join(', '));
    if (existsSync(join(library, 'VERSION')) && version() > lock.version) {
      console.warn('Canonical library is newer. Run node scripts/city-library.mjs pull when ready.');
    }
    console.log('Verified library version', lock.version, local.size, 'files');
  } else sync(command, option === '--force');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
