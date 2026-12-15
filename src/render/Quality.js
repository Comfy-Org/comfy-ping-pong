import * as THREE from 'three';

/**
 * How rich a picture to draw. A desk gets all of it. A phone has a fraction of the graphics power
 * behind a much denser screen, so it gets a lighter one that reads much the same at arm's length:
 * fewer lights lit at once, one shadow light in a room, glass that doesn't draw the street twice,
 * fewer pixels, the furniture's pictures at half size, and a TV that stays off until it's asked for.
 *
 *   high    everything (what a desktop draws, and always has)
 *   medium  a phone or tablet, unless told otherwise
 *   low     when that's still too much: no shadows, no edge smoothing, one pixel per point
 *
 * The setting is 'auto' (high at a desk, medium under a finger), 'low' or 'high'. The ⋯ sheet on
 * a touch screen sets it; ?quality=low|auto|high in the address sets it anywhere.
 */
export const SETTINGS = ['low', 'auto', 'high'];

const PROFILES = {
  high: {
    pixelRatio: 2, // at most this many device pixels per point…
    floor: null, // …and no fewer than this when frames run slow (null: 1 on a dense screen, 0.75 on a plain one)
    antialias: true, // (read once, when the renderer is made)
    lights: { shadow: 5, spot: 10, point: 2 }, // lit at once on the office floor (see LightBudget)
    roomShadows: Infinity, // how many of a room's ceiling lights cast shadows
    shadows: true,
    glass: true, // glass you see the scene through (it's drawn twice for that)
    textures: 1, // the size loaded pictures are kept at (half the size is a quarter of the memory)
    tv: true, // the office TV starts playing by itself
    hints: { gap: 0.35, most: 240, round: true }, // the pegs along an edge you can't cross (world/EdgeHints.js): how far apart, how many, how smooth
  },
  medium: { pixelRatio: 1.5, floor: 0.75, antialias: true, lights: { shadow: 2, spot: 5, point: 1 }, roomShadows: 1, shadows: true, glass: false, textures: 0.5, tv: false, hints: { gap: 0.4, most: 160, round: true } },
  low: { pixelRatio: 1, floor: 0.6, antialias: false, lights: { shadow: 0, spot: 4, point: 1 }, roomShadows: 0, shadows: false, glass: false, textures: 0.5, tv: false, hints: { gap: 0.5, most: 96, round: false } },
};
const SMALL = 512; // no picture is taken below this size across

const KEY = 'quality';
/** A phone or a tablet: the thing you point with is a finger. Decided once, as the page loads. */
const handheld = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;

function stored() {
  try {
    const asked = new URLSearchParams(location.search).get(KEY);
    if (SETTINGS.includes(asked)) return asked;
    const kept = localStorage.getItem(KEY);
    if (SETTINGS.includes(kept)) return kept;
  } catch {}
  return 'auto';
}

const nameFor = (setting) => (setting === 'auto' ? (handheld ? 'medium' : 'high') : setting);

export const quality = {
  setting: stored(),
  /** The profile's name, and the profile: quality.profile.glass, and so on. */
  get name() {
    return nameFor(this.setting);
  },
  get profile() {
    return PROFILES[this.name];
  },
  /** Remembers the choice. (Game.setQuality is what applies it to the picture.) */
  set(setting) {
    if (!SETTINGS.includes(setting)) return;
    this.setting = setting;
    try {
      localStorage.setItem(KEY, setting);
    } catch {}
  },
};

// What each light, pane of glass and picture was made as, to go back to when the setting goes up.
const cast = new WeakMap();
const clear = new WeakMap();
const whole = new WeakMap(); // texture → the picture it came with
const reduced = new WeakMap(); // that picture → a smaller copy (shared by every texture that shares it)
const sized = new WeakMap(); // material → the profile its pictures were last sized for
let allowance = Infinity; // how many more pictures this pass may resize (each is a few ms, and has to be sent again)
const queue = []; // pictures a pass has left for later (fitQueued)
const queued = new Set();

/** A loaded picture that never changes (not a canvas something draws on, or a video). */
function still(image) {
  if (typeof ImageBitmap !== 'undefined' && image instanceof ImageBitmap) return image.width > 0;
  return typeof HTMLImageElement !== 'undefined' && image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0;
}

function smaller(source, scale) {
  let small = reduced.get(source);
  if (!small) {
    const image = source.data;
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round((image.naturalWidth || image.width) * scale));
    canvas.height = Math.max(1, Math.round((image.naturalHeight || image.height) * scale));
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
    reduced.set(source, (small = new THREE.Source(canvas)));
  }
  return small;
}

/** Gives a texture the size of picture the profile wants. False if its picture hasn't arrived yet. */
function fitTexture(t, p) {
  if (t.isVideoTexture || t.isCanvasTexture || t.isDataTexture || t.isCompressedTexture || t.isCubeTexture || t.isRenderTargetTexture || t.isDepthTexture) return true;
  const original = whole.get(t) ?? t.source;
  const image = original?.data;
  if (!image) return false;
  if (typeof HTMLCanvasElement !== 'undefined' && image instanceof HTMLCanvasElement) return true; // (something may draw on it again)
  if (!still(image)) return !(typeof HTMLImageElement !== 'undefined' && image instanceof HTMLImageElement);
  // (Never under SMALL across, and not worth doing for a sliver off.)
  const scale = Math.max(p.textures, SMALL / Math.max(image.naturalWidth || image.width, image.naturalHeight || image.height));
  const made = scale <= 0.75 ? reduced.get(original) : original;
  if (made && t.source === made) return true;
  if (allowance <= 0) {
    // (Enough for one frame: it waits its turn.)
    if (!queued.has(t)) queue.push(t), queued.add(t);
    return false;
  }
  allowance--;
  const want = made ?? smaller(original, scale);
  whole.set(t, original);
  t.dispose(); // (the copy on the graphics card is the wrong size now)
  t.source = want;
  t.needsUpdate = true;
  return true;
}

/**
 * Sizes the pictures on everything under `root` for the profile. This is safe at any time (it's
 * done to each thing as it's added, before it's first drawn), which the rest of tune() isn't.
 */
export function fitTextures(root, most = Infinity) {
  const p = quality.profile;
  const name = quality.name;
  allowance = most;
  root.traverse((o) => {
    if (!o.material) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!m || sized.get(m) === name) continue;
      let all = true;
      for (const k in m) if (m[k]?.isTexture && !fitTexture(m[k], p)) all = false;
      if (all) sized.set(m, name); // (else one of its pictures is still on its way, or has to wait its turn: look again next time)
    }
  });
  allowance = Infinity;
}

/**
 * Resizes up to `most` of the pictures that a pass with a limit (fitTextures' or tune's `most`) left for
 * later. True while there are more: call it again next frame.
 */
export function fitQueued(most = 1) {
  const p = quality.profile;
  allowance = most;
  while (queue.length && allowance > 0) {
    const t = queue.pop();
    queued.delete(t);
    fitTexture(t, p);
  }
  allowance = Infinity;
  return queue.length > 0;
}

/**
 * Fits the scene to the profile: which lights cast shadows, whether glass is seen through, and
 * how big the pictures are. Call it again whenever more of the world is showing (the street and
 * the roof go up when you first visit them). True if that changed a light or a pane of glass,
 * which is what shaders are built round.
 *
 * Lights and glass are only touched in a world that's showing. One that's still being put up is
 * left exactly as it was made: the street takes its reflections as it's built (ReflectionProbe),
 * and those only come out clean with its see-through glass in them.
 *
 * @param roomLights the game room's shadow-casting ceiling lights, the most important first
 * @param most how many pictures it may resize itself; the rest are left for fitQueued, a frame at a
 *   time: those that arrive while you're walking about (the street's, as it's built behind your back)
 */
export function tune(scene, roomLights = [], most = Infinity) {
  const p = quality.profile;
  const done = new Set();
  let changed = false;
  const visit = (o) => {
    if (o.isLight) {
      // (Whether a light is on just now is the light budget's business: it's fitted either way.)
      if (o.shadow) {
        if (!cast.has(o)) cast.set(o, o.castShadow);
        const at = roomLights.indexOf(o);
        const want = cast.get(o) && p.shadows && (at < 0 || at < p.roomShadows);
        if (o.castShadow !== want) {
          o.castShadow = want;
          changed = true;
        }
      }
    } else if (!o.visible) return;
    else if (o.material) {
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        if (!m?.isMeshPhysicalMaterial || done.has(m)) continue;
        done.add(m);
        if (!clear.has(m)) {
          if (!(m.transmission > 0)) continue;
          clear.set(m, m.transmission);
        }
        // Without it the pane is still glass: tinted, see-through by its opacity, and shiny.
        const want = p.glass ? clear.get(m) : 0;
        if (m.transmission !== want) {
          m.transmission = want;
          changed = true;
        }
      }
    }
    for (const child of o.children) visit(child);
  };
  visit(scene);
  fitTextures(scene, most);
  return changed;
}
