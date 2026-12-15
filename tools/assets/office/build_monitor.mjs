/**
 * Builds the desk monitors: a 27-inch screen (0.62 wide, 0.40 high) on a neck and a flat foot,
 * 0.50 to the top. Two of them, the same shape: `monitor_black.glb`, black all over, and
 * `monitor_white.glb`, white behind a black glass front. The screen faces +Z and is off.
 *
 * The repeated monitors share one finish. The raised desk has a wider screen on a walnut shelf.
 *
 * Usage (from the repo root): node tools/assets/office/build_monitor.mjs [black|white out.glb | shelf [out.glb]]
 * With no arguments it writes all three models into public/assets/office/.
 */
import { box, column, prop, roundRect, tube } from './kit.mjs';

const SIZE = [0.62, 0.5, 0.2];
const PANEL = { w: 0.62, h: 0.4, thick: 0.03, front: 0.064, bottom: 0.1 };
const GLASS = '#050608';

const LOOKS = {
  black: { shell: '#17181b', back: '#17181b', stand: '#1b1c1f', mark: '#3a3c40', rim: 0.008, chin: 0.02 },
  white: { shell: '#e6e7e4', back: '#dfe0dd', stand: '#e9eae7', mark: '#e6e7e4', rim: 0.004, chin: 0.004 },
};

async function build(look, out) {
  const { shell, back, stand, mark, rim, chin } = LOOKS[look];
  const { w, h, thick, front, bottom } = PANEL;
  const mid = bottom + h / 2;
  const p = prop(`monitor_${look}`, { satin: { roughness: 0.4 } });

  // The foot and the neck, which stands behind the screen.
  p.add('satin', stand, column(roundRect(-0.135, -0.1, 0.135, 0.1, 0.02, 2), 0, 0.012, 0.003));
  p.add('satin', stand, box(0.075, 0.25, 0.045, 0.006).translate(0, 0.012 + 0.125, -0.03));

  // The screen: its case, the thicker part of the back that the neck holds, and the glass.
  p.add('satin', shell, box(w, h, thick, 0.004).translate(0, mid, front - thick / 2));
  p.add('satin', back, box(0.42, 0.26, 0.024, 0.008).translate(0, mid, front - thick - 0.011));
  p.add('satin', GLASS, box(w - 2 * rim, h - rim - chin, 0.002).translate(0, mid + (chin - rim) / 2, front));
  // The maker's mark on the chin (the black one's chin is wide enough to have one).
  if (chin > 0.012) p.add('satin', mark, box(0.03, 0.005, 0.001).translate(0, bottom + chin / 2, front));

  await p.save(out, { size: SIZE });
}

// The raised workstation at 0:43 has a sleeping widescreen turned toward the
// aisle, a shallow wooden riser and an open tray. Sizes use the 1.5 m desk.
async function buildShelf(out) {
  const p=prop('monitor_shelf',{satin:{roughness:.54},screen:{name:'display_face',roughness:.32,metalness:.12}});
  const walnut='#644737', edge='#85624d', dark='#27292a';
  const piece=(w,h,d,x,y,z,color,tilt=0)=>p.add('satin',color,
    box(w,h,d,.002).rotateZ(tilt).translate(x,y,z));
  piece(.99,.019,.246,0,.146,0,walnut);
  piece(.99,.006,.005,0,.148,.123,edge);
  for(const side of [-1,1]) piece(.018,.14,.240,side*.484,.072,0,walnut);
  piece(.015,.149,.122,-.345,.071,.038,'#c1beb0',-.36);
  for(const x of [-.15,.04]) piece(.045,.107,.093,x,.058,.025,dark,-.23);
  // The low dark organizer is open on top.
  piece(.210,.007,.18,.369,.005,.083,dark);
  for(const x of [.268,.47]) piece(.008,.112,.18,x,.058,.083,'#3a3436');
  for(const z of [-.003,.169]) piece(.21,.110,.008,.369,.058,z,'#393436');

  const swivel=.48;
  const monitor=(geo,color,finish='satin')=>p.add(finish,color,
    geo.rotateY(swivel).translate(.022,.1555,0));
  monitor(column(roundRect(-.126,-.085,.126,.085,.013,3),0,.009,.002),'#4b4b4a');
  monitor(box(.063,.168,.029,.004).translate(0,.09,-.037),'#494a49');
  monitor(box(.704,.398,.027,.004).translate(0,.279,-.025),dark);
  monitor(box(.692,.385,.002,.001).translate(0,.280,-.010),'#23333c','screen');
  monitor(box(.037,.014,.020,.003).translate(.144,.484,-.023),'#27282a');
  p.add('satin','#35373a',tube([[.13,.30,-.08],[.16,.217,-.078],[.18,.166,-.092],
    [.11,.157,-.105],[.055,.153,-.13],[.008,.109,-.14],[-.054,.083,-.121]],.0032,6,18));
  // Pale lead on the birch in front of the right cubby.
  p.add('satin','#d8d4bf',tube([[.35,.023,.099],[.34,.014,.15],[.286,.007,.178],
    [.20,.005,.190],[.13,.005,.176],[.102,.007,.149]],.0029,6,20));
  await p.save(out);
}

const [look, out] = process.argv.slice(2);
if (look === 'shelf') {
  await buildShelf(out ?? 'public/assets/office/monitor_shelf.glb');
} else if (look) {
  if (!LOOKS[look] || !out) throw new Error('usage: build_monitor.mjs [black|white out.glb | shelf [out.glb]]');
  await build(look, out);
} else {
  await buildShelf('public/assets/office/monitor_shelf.glb');
  for (const each of Object.keys(LOOKS)) await build(each, `public/assets/office/monitor_${each}.glb`);
}
