// The two-player cabinet beside the drinks fridge at 0:28. The overall
// footprint and the playable rim centres are inherited from the game.
// Fabric drape, target rectangles and net spacing are estimated from the frame.
import { box, extrude, prop, rod, sheet, span } from './kit.mjs';

const cabinet = prop('arcade_basketball');
const black = '#232425', webbing = '#333337', tubing = '#414447';
function tube(a, b, radius = .014, color = tubing) {
  cabinet.add('satin', color, rod(a, b, radius, 8));
}
function rampY(x, z) {
  const t = (z + 1.04) / 2.16;
  return .665 + .48 * (1 - t) ** 2 + .066 * (x / .56) ** 2;
}
// Daylight crossing the black sling in the 0:28 frame. The soft edge
// follows the sag; the two interruptions line up with the window framing.
function daylight(x, y, z) {
  const across = z + 0.32 * x - 0.71 * (y - 0.78) + 0.07;
  const edge = (distance, width) => Math.max(0, Math.min(1, distance / width));
  const band = edge(0.19 - Math.abs(across), 0.075);
  const mullion = Math.min(Math.abs(x + 0.21 + z * 0.21), Math.abs(x - 0.35 + z * 0.21));
  return 1 + 3.9 * band * edge(mullion - 0.022, 0.037);
}

// The sling pulls tight along the side seams and gathers at the return.
cabinet.add('matte', black, sheet((u, v) => {
  const x = (u - 0.5) * 1.12, z = 1.12 - v * 2.16;
  const fold = Math.sin(u * 21 + v * 6) * Math.sin(Math.PI * u);
  return [x, rampY(x, z) + 0.013 * fold * v, z];
}, 38, 32, 0.007), { shade: daylight });
// The lip in the walkthrough is a cloth sleeve. The upper hem follows the
// transverse support while extra cloth gathers along the lower edge.
function sleeve(u, v) {
  const tension = Math.sin(Math.PI * u);
  const folds = Math.sin(30 * u + 2.4 * v) + 0.45 * Math.sin(48 * u - v);
  const slack = (1 - v) * tension;
  return [
    (u - 0.5) * 1.16,
    0.63 + 0.182 * v - tension * 0.017 + slack * folds * 0.012,
    1.17 + 0.025 * Math.sin(Math.PI * v) + slack * folds * 0.014
  ];
}
cabinet.add('matte', webbing, sheet(sleeve, 40, 8, 0.012));
for (const edge of [0, 1]) {
  let a = sleeve(0, edge);
  for (let i = 1; i <= 32; i++) {
    const b = sleeve(i / 32, edge);
    tube(a, b, edge ? 0.017 : 0.004, black);
    a = b;
  }
}

const back = -1.08;
cabinet.add('satin', '#212022', extrude([
  [-.56,1.29],[.56,1.29],[.56,1.96],[.505,2.014],
  [-.505,2.014],[-.56,1.96]
], back-.040, back, .004));
// The rear apron laps onto the bed below the targets. Its lower edge
// hangs in a shallow arc where the fabric is stretched between the posts.
cabinet.add('matte',black,sheet((u,v) => {
  const x=(u-.5)*1.12;
  return [x,1.32-v*(1.32-rampY(x,-1.033)),back+.012+v*.035];
},18,2,.006));
for (const x of [-.285,.27]) {
  cabinet.add('satin','#9b3037',box(.324,.243,.007).translate(x,1.742,back+.003));
  cabinet.add('matte','#e2dfd2',box(.300,.222,.006).translate(x,1.742,back+.009));
  cabinet.add('satin','#762e33',span([x-.049,1.53,back],[x+.049,1.59,-.964],.003));
}
for (const side of [-1,1]) {
  const x = side*.575;
  tube([x,.029,-1.17],[x,2.080,-1.112],.019);
  tube([x,.024,-1.17],[x,.024,-.85],.024,black);
  tube([x,.034,.966],[x,.80,1.16],.020);
  tube([x,.024,.965],[x,.024,.766],.024,black);
  tube([x,.06,-1.14],[x,.695,1.11],.010);
  tube([x,.612,1.13],[x,1.14,-1.12],.014);
  tube([x,2.078,-1.122],[x,2.078,-.685],.022,black);
  tube([x,2.08,-.685],[x,.82,1.14],.014,webbing);
  // Two families of woven diagonal strands, clipped to the net outline.
  // Normalized u follows the chute. v is the height above its side seam.
  function netPoint(u,v) {
    const z = -1.085 + 2.225*u;
    const lower = rampY(.56,z);
    const upper = 2.07 - 1.25*Math.max(0,(u-.18)/.82);
    return [x - side*.014*Math.sin(Math.PI*u)*Math.sin(Math.PI*v),
      lower + (upper-lower)*v, z];
  }
  for (const slope of [-2,2]) {
    for (let i=-48; i<=72; i++) {
      const intercept=i/24;
      const start=Math.max(0,Math.min(-intercept/slope,(1-intercept)/slope));
      const end=Math.min(1,Math.max(-intercept/slope,(1-intercept)/slope));
      if (end-start < .002) continue;
      let a=netPoint(start,slope*start+intercept);
      for (let k=1;k<=3;k++) {
        const u=start+(end-start)*k/3;
        const b=netPoint(u,slope*u+intercept);
        cabinet.add('matte','#686862',rod(a,b,.0018,3));
        a=b;
      }
    }
  }
  const edge = (t,h) => {
    const z=-1.04+t*2.16;
    return [side*.558,rampY(.558,z)+h,z];
  };
  cabinet.add('matte',webbing,sheet((u,v)=>edge(u,.007+.033*v),14,1,.004));
}
tube([-.575,1.283,-1.16],[.575,1.283,-1.16]);
tube([-.575,.031,.965],[.575,.031,.965]);
await cabinet.save(process.argv[2] ?? 'public/assets/office/arcade_basketball.glb');
