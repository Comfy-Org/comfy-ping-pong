import { defineConfig } from 'vite';
import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { gzip, gzipSync } from 'node:zlib';
import { promisify } from 'node:util';
import { attachRelay } from './server/relay.js';
import { cityPaths } from './src/cities/shared/MapPaths.js';
import { cityTimetables } from './src/cities/shared/Timetable.js';

// Extra hostnames the dev server answers to: Tailscale (tailnet-only HTTPS via `npm run tailnet`)
// plus common tunnel services. Vite itself stays bound to localhost.
const tunnelHosts = ['.ts.net', '.trycloudflare.com', '.ngrok-free.app', '.ngrok.app'];

/**
 * GET /__share-origin → { origin } — the `tailscale serve` HTTPS address that proxies to this
 * server, so a host playing on localhost can hand out a link that works on the tailnet.
 */
function shareOrigin(server) {
  server.middlewares.use('/__share-origin', (req, res) => {
    const port = server.httpServer.address()?.port;
    execFile('tailscale', ['serve', 'status', '--json'], { timeout: 3000 }, (err, stdout) => {
      let origin = null;
      try {
        const web = JSON.parse(stdout || '{}').Web ?? {};
        for (const [hostPort, cfg] of Object.entries(web)) {
          const proxies = Object.values(cfg.Handlers ?? {}).map((h) => h.Proxy ?? '');
          if (proxies.some((p) => /\/\/(127\.0\.0\.1|localhost):(\d+)/.exec(p)?.[2] === String(port))) {
            origin = `https://${hostPort.replace(/:443$/, '')}`;
          }
        }
      } catch {}
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ origin }));
    });
  });
}

// The office TV plays the purz.tv channel. purz.tv can't be framed and its clips have no CORS
// headers, so the game fetches the manifest and clips through this same-origin proxy instead
// (WebGL can only use video it's allowed to read).
const proxy = {
  '/purz': {
    target: 'https://purz.tv',
    changeOrigin: true,
    rewrite: (p) => p.replace(/^\/purz/, ''),
  },
};

/**
 * For `vite preview` (the built game, which is what to give a phone on a slow connection):
 *
 *  - Models go out gzipped. They're two thirds of the download and mostly plain numbers, which
 *    squeeze to about 60%; the preview server only compresses text by itself.
 *  - Files are kept by the browser, so coming back doesn't ask for a hundred of them again. Built
 *    files have their contents in their names and keep for good; the rest keep for ten minutes
 *    and are then used while a fresh copy is fetched behind.
 */
function slowLinks(server) {
  const root = path.resolve(server.config.root, server.config.build.outDir);
  const zip = promisify(gzip);
  const zipped = new Map(); // file → { mtimeMs, body }
  const KEEP = 'public, max-age=600, stale-while-revalidate=604800';
  server.middlewares.use(async (req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    let name;
    try {
      name = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    } catch {
      return next();
    }
    if (name.startsWith('/purz/') || name.startsWith('/__')) return next();
    const hashed = /^\/assets\/[^/]+-[\w-]{8,}\.\w+$/.test(name);
    const kept = hashed ? 'public, max-age=31536000, immutable' : /\.(glb|mp3|webp|png|jpe?g|json|woff2?)$/.test(name) ? KEEP : null;
    if (!kept) return next();

    if (name.endsWith('.glb') && /\bgzip\b/.test(req.headers['accept-encoding'] ?? '')) {
      const file = path.join(root, name);
      if (!file.startsWith(root + path.sep)) return next();
      try {
        const { mtimeMs } = await fs.stat(file);
        let entry = zipped.get(file);
        if (entry?.mtimeMs !== mtimeMs) zipped.set(file, (entry = { mtimeMs, body: await zip(await fs.readFile(file), { level: 6 }) }));
        res.writeHead(200, {
          'Content-Type': 'model/gltf-binary',
          'Content-Encoding': 'gzip',
          'Content-Length': entry.body.length,
          'Cache-Control': kept,
          Vary: 'Accept-Encoding',
        });
        return res.end(req.method === 'HEAD' ? undefined : entry.body);
      } catch {
        return next(); // (not there, or unreadable: the usual 404)
      }
    }
    // Everything else is served as usual, but with our say on how long it keeps.
    const writeHead = res.writeHead;
    res.writeHead = function (code, ...rest) {
      const headers = rest.find((r) => r && typeof r === 'object');
      // (A file that isn't there is answered with the page itself: that's not to be kept as the file.)
      const type = String((headers && Object.entries(headers).find(([k]) => /^content-type$/i.test(k))?.[1]) ?? this.getHeader('Content-Type') ?? '');
      if ((code === 200 || code === 304) && !type.includes('text/html')) {
        if (headers) for (const k of Object.keys(headers)) /^cache-control$/i.test(k) && delete headers[k];
        this.setHeader('Cache-Control', kept);
      }
      return writeHead.call(this, code, ...rest);
    };
    next();
  });
}

/**
 * Files in the build that are changed while the stream is live: the panel's settings, edited by
 * hand (stream/Sidebar.js), and whether the update screen is up (stream/Brb.js: maintenance.json,
 * which scripts/stream-maintenance.mjs writes). A build empties dist and copies public/ into it
 * again, which would put the default back over whatever was there; so what's there is read before
 * the build and written back after it. With no such file in dist yet, the default from public/ is
 * what the build leaves.
 *
 * For the update screen that's the whole point of it: it's put up so that a build can be made
 * behind it, and the build mustn't be what takes it down. Nor what puts it up: whatever public/
 * says, a build leaves the screen as the stream has it.
 */
export const LIVE_FILES = ['stream/sidebar.json', 'stream/maintenance.json'];
export function keepLive(files = LIVE_FILES) {
  let out = path.resolve('dist');
  const kept = new Map();
  return {
    name: 'keep-live-files',
    apply: 'build',
    configResolved(config) {
      out = path.resolve(config.root, config.build.outDir);
    },
    async buildStart() {
      kept.clear();
      for (const f of files) {
        try {
          kept.set(f, await fs.readFile(path.join(out, f)));
        } catch {
          // (Not there: nothing to keep.)
        }
      }
    },
    async closeBundle() {
      for (const [f, body] of kept) {
        await fs.mkdir(path.dirname(path.join(out, f)), { recursive: true });
        await fs.writeFile(path.join(out, f), body);
      }
    },
  };
}

const compressedSize = text => gzipSync(text).length;

export default defineConfig({
  // IPv4 loopback explicitly: `tailscale serve` proxies to 127.0.0.1, and plain "localhost" can bind ::1 only.
  server: { host: '127.0.0.1', allowedHosts: tunnelHosts, proxy },
  preview: { host: '127.0.0.1', allowedHosts: tunnelHosts, proxy },
  plugins: [
    cityPaths(compressedSize),
    cityTimetables(compressedSize),
    {
      name: 'pingpong-relay',
      configureServer(server) {
        attachRelay(server.httpServer);
        shareOrigin(server);
      },
      configurePreviewServer(server) {
        attachRelay(server.httpServer);
        shareOrigin(server);
        slowLinks(server);
      },
    },
    keepLive(),
  ],
});
