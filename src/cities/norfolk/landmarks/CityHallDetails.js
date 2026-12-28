import { FRONTAGE as t } from '../materials.js';
import { around, lights } from './StreetFront.js';
import { doors } from './NorthTrim.js';

// Stonework and joinery on the short City Hall frontage.
// The return walls are already shortened to the survey chord by NorthFronts.
export function entranceLights({ band, panel }, x, pitch) {
  const half = pitch / 2, leaf = Math.min(1.13, half - 0.25);
  const metal = t.slate;
  for (const sign of [-1, 1]) {
    const u = x + sign * (half - 0.253);
    band(u - 0.091, u + 0.091, 1.58, 2.19, 0.347, metal, 0.187);
    panel(u - 0.063, u + 0.063, 1.67, 2.1, t.shop, 0.356);
    for (const y of [1.62, 2.1]) band(u - 0.121, u + 0.121, y, y + 0.043, 0.379, metal, 0.205);
    const d = x + sign * leaf / 2;
    panel(d - leaf * 0.45, d + leaf * 0.45, 0.29, 0.416, metal, 0.128);
    panel(d - leaf * 0.45, d + leaf * 0.45, 0.89, 0.962, metal, 0.132);
    // Tall matching sidelights above a solid kickplate.
    const l = x + sign * (leaf + 0.03), r = x + sign * (half - 0.394);
    const a = Math.min(l, r), b = Math.max(l, r);
    if (b - a < 0.16) continue;
    band(a, b, 0.086, 0.56, 0.173, metal);
    panel(a + 0.065, b - 0.065, 0.171, 0.464, t.recess, 0.189);
    panel((a + b) / 2 - 0.026, (a + b) / 2 + 0.026, 0.55, 2.77, metal, 0.134);
  }
  for (let i = -2; i <= 2; i++) {
    const a = x + i * (pitch - 0.78) / 6;
    panel(a - 0.023, a + 0.023, 2.8, 3.45, metal, 0.144);
  }
  band(x - leaf - 0.14, x + leaf + 0.14, 0, 0.066, 0.53, t.cornice);
  band(x - leaf - 0.18, x + leaf + 0.18, 0, 0.036, 0.76, t.precast, 0.53);
}

// Half the spacing of the posts carrying the two deep canopy ribs.
const visitorPost = 2.408;

// The visitor centre photographs show an uninterrupted metal roof
// above a glazed clerestory. The long ridge behind it is a separate
// volume. Keep the tip and the rear corners inside the survey.
export function annexRoof(mass, { length, rect, band }, base) {
  const x = length / 2;
  const rim = d => rect(x - 5.23 - d, x + 5.23 + d, 3.09 + d, -4.22 - d);
  mass.loft(rim(0), rim(0.36), base - 0.19, base + 0.13, t.silver, { soffit: true });
  mass.block(rim(0.36), { base: base + 0.13, top: base + 0.24, tone: t.patina, edges: false });
  band(x - 5.59, x + 5.59, base + 0.16, base + 0.214, 3.486, t.silver, 3.42);
  // Continue each standing seam up the splayed soffit to the green
  // hem. The side sheets turn through a mitre at the front corners.
  const fold = (foot, head) => mass.loft(foot, head, base - 0.22, base + 0.13, t.patina);
  for (let j = -12; j <= 12; j++) {
    const u = x + j * 0.422;
    band(u - 0.016, u + 0.016, base - 0.221, base - 0.187, 3.09, t.patina, 0.13);
    const strip = d => rect(u - 0.016, u + 0.016, d, d - 0.041);
    fold(strip(3.09), strip(3.472));
  }
  for (const sign of [-1, 1]) {
    const side = (d, w, front, back) => {
      const u = x + sign * d;
      return rect(u - w / 2, u + w / 2, front, back);
    };
    for (let j = 1; j <= 7; j++) {
      const v = 3.09 - j * 0.422;
      mass.block(side(5.145, 0.17, v, v - 0.032), {
        base: base - 0.22, top: base - 0.187, tone: t.patina, soffit: true, edges: false,
      });
      fold(side(5.23, 0.041, v, v - 0.032), side(5.61, 0.041, v, v - 0.032));
    }
    fold(side(5.23, 0.045, 3.104, 3.06), side(5.61, 0.045, 3.47, 3.426));
    mass.block(side(5.608, 0.036, 3.486, -4.58), {
      base: base + 0.16, top: base + 0.214, tone: t.silver, soffit: true, edges: false,
    });
  }
  // The two deeper ribs land on the white clerestory posts. Taper
  // their undersides towards the folded lip of the cantilever.
  for (const sign of [-1, 1]) {
    const u = x + sign * visitorPost;
    const rib = d => rect(u - 0.082, u + 0.082, d, 0.136);
    mass.loft(rib(0.8), rib(2.974), base - 0.52, base - 0.259, t.paint[0], { soffit: true });
    band(u - 0.119, u + 0.119, base - 0.26, base - 0.185, 2.99, t.silver, 0.121);
    band(u - 0.166, u + 0.166, base - 0.567, base - 0.482, 0.831, t.silver, 0.446);
  }
}

// The white portal stands forward of the continuous glass screen.
// Return the jambs and head to the mullions, leaving a dark reveal
// around the centre lights and a narrow glazed strip on either side.
function clerestoryPortal({ band, panel }, x, top) {
  const span = visitorPost, head = top - 0.5;
  band(x - span - 0.146, x + span + 0.146, head - 0.32, head, 0.823, t.lintel, 0.122);
  band(x - span, x + span, head - 0.394, head - 0.32, 0.654, t.slate, 0.084);
  band(x - span, x + span, 5.19, 5.31, 0.557, t.silver, 0.1);
  for (const sign of [-1, 1]) {
    const post = x + sign * span, inner = post - sign * 0.146;
    band(post - 0.101, post + 0.101, 5.28, head - 0.32, 0.546, t.paint[0], 0.083);
    band(inner - 0.045, inner + 0.045, 5.31, head - 0.394, 0.49, t.slate, 0.089);
    const stile = x + sign * 1.605;
    panel(stile - 0.041, stile + 0.041, 5.31, head - 0.394, t.slate, 0.175);
  }
}

// From the forecourt the solid panelled wing is on the viewer's left
// (the high end of the wall). Keep the pale field free of lettering.
// Opposite it the tall display cases stand off the recessed plinth.
function forecourtWings(glass, f, left, right, w, top) {
  const { band, panel } = f;
  for (const [a, b] of [[0, left], [right, w]]) {
    // Carry the folded edge around the smooth soffits flanking the
    // ribbed entrance. Centre a downlight over each display position.
    band(a, b, 4.823, 4.895, 1.56, t.paint[0], 1.472);
    for (let j = 0; j < 3; j++) {
      const u = a + (j + 0.5) * (b - a) / 3;
      band(u - 0.24, u + 0.24, 4.854, 4.894, 0.964, t.silver, 0.771);
      band(u - 0.19, u + 0.19, 4.845, 4.861, 0.922, t.shop, 0.813);
    }
    band(a, b, 5.18, top - 0.09, 0.124, t.paint[0]);
    band(a, b, top - 0.09, top + 0.07, 0.186, t.silver, -0.14);
    for (let i = 1; i < 4; i++) {
      const u = a + (b - a) * i / 4;
      panel(u - 0.014, u + 0.014, 5.18, top - 0.09, t.cornice, 0.136);
    }
  }
  band(right, w, 0.05, 4.89, 0.178, t.paint[0]);
  band(right, w, 0.04, 0.28, 0.214, t.cornice);
  for (let i = 1; i < 4; i++) {
    const u = right + (w - right) * i / 4;
    panel(u - 0.012, u + 0.012, 0.28, 4.89, t.cornice, 0.19);
  }
  band(0, left, 0.04, 0.48, 0.119, t.recess);
  band(0, left, 0.48, 0.64, 0.277, t.lintel);
  const pitch = left / 3;
  for (let i = 0; i < 3; i++) {
    const l = i * pitch + 0.16, r = (i + 1) * pitch - 0.16;
    lights(glass, f, l, r, 0.64, 4.43, 1, t.silver, i);
    for (const u of [l, r]) band(u - 0.044, u + 0.044, 0.64, 4.43, 0.157, t.lintel);
    band(l - 0.08, r + 0.08, 0.61, 0.78, 0.304, t.paint[0]);
    band(l - 0.08, r + 0.08, 4.37, 4.58, 0.248, t.paint[0]);
    // Folded aluminium case edges and a recessed light below each hood.
    for (const d of [l + 0.058, r - 0.058]) {
      band(d - 0.021, d + 0.021, 0.78, 4.37, 0.135, t.silver, 0.052);
    }
    band(l, r, 0.781, 0.836, 0.248, t.silver, 0.056);
    band(l - 0.079, r + 0.079, 4.551, 4.607, 0.365, t.silver, 0.081);
    band(l + 0.082, r - 0.082, 4.524, 4.552, 0.324, t.shop, 0.261);
  }
}

// Preserve the model's level approach. Pale metal surrounds divide the
// entrance from the tall display lights, which carry no text or imagery.
export function visitorFront(glass, f, front, top) {
  const { length: w, band, panel } = f, x = w / 2;
  const left = x - 3.21, right = x + 3.21;
  panel(0, w, 0.04, top, t.paint[0], 0.029);
  band(0, w, 4.89, 5.08, front ? 1.57 : 0.291, t.lintel);
  band(0, w, 5.08, 5.18, front ? 1.61 : 0.322, t.silver);
  if (!front) {
    const count = Math.max(1, Math.round(w / 2.27)), pitch = w / count;
    band(0, w, 0.07, 0.53, 0.159, t.cornice);
    band(0, w, 5.18, top - 0.09, 0.124, t.precast);
    band(0, w, top - 0.09, top + 0.07, 0.186, t.silver, -0.14);
    for (let j = 0; j < count; j++) {
      const u = j * pitch, l = u + 0.215, r = u + pitch - 0.215;
      lights(glass, f, l, r, 0.64, 4.51, 2, t.silver, j);
      band(l - 0.076, r + 0.076, 0.51, 0.658, 0.29, t.lintel);
      band(l - 0.076, r + 0.076, 4.49, 4.601, 0.252, t.precast);
      const mid = (l + r) / 2;
      band(mid - 0.032, mid + 0.032, 0.66, 4.5, 0.118, t.silver);
      band(l, r, 3.894, 3.96, 0.147, t.silver);
      band(l - 0.089, l, 0.66, 4.53, 0.144, t.lintel);
      band(r, r + 0.089, 0.66, 4.53, 0.144, t.lintel);
      for (const d of [u, u + pitch / 2]) panel(d, d + 0.028, 5.19, top - 0.09, t.cornice, 0.136);
    }
    return;
  }
  forecourtWings(glass, f, left, right, w, top);
  // Ribbed metal soffit with a folded edge and inset downlights.
  band(left, right, 4.872, 4.895, 1.48, t.roofs[1], 0.23);
  for (let i = -16; i <= 16; i++) {
    const u = x + i * 0.19;
    band(u - 0.012, u + 0.012, 4.854, 4.876, 1.47, t.silver, 0.235);
  }
  band(left, right, 4.823, 4.895, 1.56, t.paint[0], 1.472);
  lights(glass, f, left, right, 5.18, top - 0.18, 8, t.silver, 1);
  for (const y of [5.64, top - 0.73]) band(left, right, y, y + 0.075, 0.15, t.silver);
  for (let j = 0; j <= 8; j++) {
    const u = left + (right - left) * j / 8;
    band(u - 0.031, u + 0.031, 5.18, top - 0.19, 0.158, t.silver);
  }
  clerestoryPortal(f, x, top);
  for (const s of [-1, 1]) {
    const post = x + s * visitorPost, side = x + s * 2.147;
    band(post - 0.108, post + 0.108, 5.18, top - 0.19, 0.751, t.paint[0], 0.534);
    band(post - 0.151, post + 0.151, 5.18, 5.302, 0.801, t.silver, 0.467);
    for (const y of [5.64, top - 0.73]) {
      band(post - 0.049, post + 0.049, y, y + 0.075, 0.572, t.silver, 0.107);
    }
    lights(glass, f, side - 1.046, side + 1.046, 0.19, 4.85, 2, t.silver, 2);
    band(side - 1.046, side + 1.046, 0.06, 0.22, 0.176, t.silver);
    band(post - 0.105, post + 0.105, 0.04, 4.92, 0.262, t.lintel);
    const jamb = x + s * 1.16;
    band(jamb - 0.079, jamb + 0.079, 0.05, 4.89, 0.219, t.paint[0]);
    band(post - 0.136, post + 0.136, 0.04, 0.19, 0.294, t.silver);
    const leaf = x + s * 0.55;
    band(leaf - 0.494, leaf + 0.494, 0.962, 1.046, 0.134, t.silver);
    band(leaf - 0.494, leaf + 0.494, 0.263, 0.357, 0.152, t.silver);
    band(side - 1.046, side + 1.046, 2.62, 2.702, 0.158, t.silver);
    for (const d of [0.81, 2.19]) {
      const u = x + s * d;
      band(u - 0.101, u + 0.101, 4.807, 4.879, 1.14, t.slate, 0.929);
      band(u - 0.077, u + 0.077, 4.798, 4.81, 1.112, t.shop, 0.957);
    }
  }
  lights(glass, f, x - 1.1, x + 1.1, 0.05, 4.85, 2, t.silver);
  doors(f, x, 1.1, t.silver, 2.62);
  band(x - 1.161, x + 1.161, 2.69, 2.84, 0.212, t.lintel);
  band(x - 1.164, x + 1.164, 3.98, 4.84, 0.212, t.paint[0]);
  band(x - 1.1, x + 1.1, 3.91, 3.98, 0.19, t.silver);
  // Box out the transom below the portal. The two slim end lights
  // flank the paired doors without narrowing the level landing.
  band(x - 1.24, x + 1.24, 3.84, 4.008, 0.296, t.lintel, 0.069);
  for (const sign of [-1, 1]) {
    const u = x + sign * 0.827;
    band(u - 0.026, u + 0.026, 2.84, 3.84, 0.181, t.lintel, 0.071);
  }
  for (const y of [3.15, 4.22]) band(left, right, y, y + 0.074, 0.142, t.silver);
}

// Keep the hotel plant back from the street parapet, on the short
// return of the L. The far wing continues beyond the modelled area.
export function hotelRoof(mass, { rect }, top) {
  const rim = d => rect(5.7 - d, 14.9 + d, -3.4 + d, -7.16 - d);
  mass.block(rim(0.18), { base: top, top: top + 0.19, tone: t.slate, edges: false });
  mass.block(rim(0), { base: top + 0.19, top: top + 1.79, tone: t.recess, roof: t.roofs[1], edges: false });
  around(mass, rim(0), ({ length: w, band }) => {
    for (let i = 0; i < 8; i++) {
      const h = top + 0.29 + i * 0.18;
      band(0, w, h, h + 0.09, 0.082, t.silver);
    }
    const n = Math.round(w / 2);
    for (let i = 0; i < n; i++) {
      const x = i * w / n;
      band(x - 0.067, x + 0.067, top + 0.18, top + 1.77, 0.107, t.cornice, -0.11);
    }
    band(-0.12, w + 0.12, top + 1.71, top + 1.84, 0.13, t.precast, -0.13);
  });
}

// The hotel base has paired sash windows over larger display panes.
// Course the masonry around the piers without covering any glass.
export function hotelPodium({ band, panel }, x, pitch) {
  const a = x - pitch / 2, b = x + pitch / 2;
  // The walk clips the outside corner. Continue the entrance courses
  // above the display lights and keep new trim off the pavement.
  for (let i = 7; i <= 13; i++) {
    const y = i * 0.537;
    panel(a, b, y, y + 0.035, t.cornice, 0.038);
  }
  for (const s of [-1, 1]) {
    const u = x + s * pitch * 0.2, r = pitch * 0.15;
    for (const d of [u - r - 0.044, u + r + 0.044]) {
      band(d - 0.042, d + 0.042, 4.754, 7.08, 0.126, t.precast);
    }
    band(u - r - 0.12, u + r + 0.12, 4.604, 4.754, 0.176, t.precast);
    band(u - r - 0.11, u + r + 0.11, 7.08, 7.211, 0.164, t.lintel);
    band(u - 0.105, u + 0.105, 7.038, 7.271, 0.194, t.precast);
    const jamb = x + s * (pitch / 2 - 0.343);
    band(jamb - 0.045, jamb + 0.045, 2.7, 3.47, 0.153, t.bronze);
    band(jamb - 0.077, jamb + 0.077, 3.47, 3.801, 0.201, t.lintel);
    const p = x + s * (pitch / 2 - 0.129);
    band(p - 0.126, p + 0.126, 4.17, 4.44, 0.243, t.cornice);
    band(p - 0.126, p + 0.126, 7.19, 7.42, 0.248, t.precast);
  }
  for (const y of [4.51, 7.32]) panel(a, b, y, y + 0.039, t.cornice, 0.043);
  band(a + 0.27, b - 0.27, 0.59, 0.692, 0.214, t.lintel);
  band(a + 0.246, b - 0.246, 3.47, 3.568, 0.217, t.precast);
  panel(a + 0.436, b - 0.436, 3.59, 3.799, t.cornice, 0.064);
  const n = Math.max(2, Math.round((pitch - 0.78) / 1.42));
  for (let k = 1; k < n; k++) {
    const u = a + 0.39 + k * (pitch - 0.78) / n;
    band(u - 0.039, u + 0.039, 0.66, 3.47, 0.133, t.bronze);
  }
  for (let k = 0; k < n; k++) {
    const u = a + 0.39 + (k + 0.5) * (pitch - 0.78) / n;
    panel(u - 0.023, u + 0.023, 2.82, 3.47, t.bronze, 0.11);
  }
  panel(a + 0.39, b - 0.39, 2.21, 2.26, t.bronze, 0.118);
}
