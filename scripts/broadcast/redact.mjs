// Keeping stream keys out of everything that's printed (scripts/stream-broadcast.mjs): the log, the status line,
// --dry-run, and whatever ffmpeg says on its way through.
//
// Two nets, one under the other. The first knows the secrets it was given (each key, each whole address, and the
// same again as they're written inside ffmpeg's tee string and inside a URL) and takes them out wherever they turn
// up. The second knows nothing: any rtmp address at all is cut back to its server and its first folder, so a key
// that arrived some way nobody thought of still isn't printed.

export const MASK = '****';

/** An rtmp address, as far as it runs (a backslash carries the next character with it: ffmpeg's tee escapes). */
const RTMP = /\b(rtmp(?:s|t|e|ts|te)?):\/\/((?:\\.|[^\s'"|\]\\])+)/gi;
/** A Twitch key wherever it's seen: they all look like this. */
const TWITCH = /\blive_\d{4,}_[A-Za-z0-9]{8,}\b/g;
/** key=…, streamkey=…, token=… and the like in a query string or a sentence. */
const NAMED = /\b((?:stream[_-]?)?key|token|secret|passw(?:or)?d|auth)=([^\s&'"|\]]+)/gi;

/** `rtmps://host/app/the-key?x=y` → `rtmps://host/app/****`. Nothing after the first folder is kept, nor a name and password before the host. */
export function redactUrl(scheme, rest) {
  const cut = rest.search(/[/?#]/);
  const host = (cut < 0 ? rest : rest.slice(0, cut)).replace(/^.*@/, `${MASK}@`);
  if (cut < 0) return `${scheme}://${host}`;
  const after = rest.slice(cut);
  if (after[0] !== '/') return `${scheme}://${host}${after[0]}${MASK}`;
  const parts = after.slice(1).split(/(?=[/?#])/);
  const app = parts[0] ?? '';
  return `${scheme}://${host}/${app}${parts.length > 1 ? `${parts[1][0]}${MASK}` : ''}`;
}

/** The ways one secret can be written: as it is, inside a tee string, and inside a URL. */
function spellings(secret) {
  const tee = secret.replace(/([\\'|])/g, '\\$1');
  const out = [secret, tee];
  try {
    out.push(encodeURIComponent(secret));
  } catch {}
  return out;
}

/**
 * What's secret in a secret. A key is, all of it. Of a whole address, it's what comes after the server and the
 * first folder, and each piece of that: the server's name is left to be read (the second net keeps it too), so a
 * line can still say which target it's about.
 */
function parts(secret) {
  const m = /^rtmp(?:s|t|e|ts|te)?:\/\/[^/?#]*(?:\/[^/?#]*)?(.*)$/i.exec(secret.trim());
  if (!m) return [secret];
  const tail = m[1].replace(/^[/?#]/, '');
  const user = /^rtmp\w*:\/\/([^/?#@]*)@/i.exec(secret.trim())?.[1] ?? '';
  return [tail, ...tail.split(/[/?#&=]/), ...user.split(':')];
}

/**
 * A function that takes the secrets out of a piece of text. `secrets`: every key and every whole address that
 * mustn't be seen (pieces under four characters are left: they'd take half the log with them).
 */
export function redactor(secrets = []) {
  const known = [...new Set(secrets.filter((s) => typeof s === 'string').flatMap(parts).filter((s) => s.trim().length >= 4).flatMap(spellings))].sort((a, b) => b.length - a.length);
  return (text) => {
    let s = String(text);
    for (const k of known) s = s.split(k).join(MASK);
    return s
      .replace(RTMP, (_, scheme, rest) => redactUrl(scheme, rest))
      .replace(TWITCH, MASK)
      .replace(NAMED, (_, name) => `${name}=${MASK}`);
  };
}

/** With no secrets told: the second net only. */
export const redact = redactor();
