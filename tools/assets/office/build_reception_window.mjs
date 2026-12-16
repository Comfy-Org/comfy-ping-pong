// The window-side pair at 0:15 in the reception walkthrough. Dimensions estimated in metres.
import { prop, sheet, rod, lathe, box, cyl } from './kit.mjs';

const chair = prop('dining_chair_black_nook');
const seat = (u,v) => {
  const side = 2*u-1;
  return [side*(.215+.014*Math.sin(Math.PI*v)), .452+.012*side*side-.016*Math.sin(Math.PI*v),
    .211-.407*v-.020*side*side];
};
const back = (u,v) => {
  const side = 2*u-1;
  return [side*(.205+.009*Math.sin(Math.PI*v)), .491+.337*v-.009*side*side,
    -.192-.055*v+.042*side*side];
};
chair.add('satin','#282a29',sheet(seat,12,10,.023));
chair.add('satin','#252626',sheet(back,16,10,.019));
for (const side of [-1,1]) {
  const x=side*.191;
  for (const [floorZ,seatZ] of [[.222,.158],[-.221,-.158]]) {
    const foot=[side*.211,.012,floorZ];
    chair.add('satin','#424344',rod(foot,[x,.439,seatZ],.009,8));
    chair.add('matte','#272929',cyl(.010,.016,8).translate(foot[0],0,foot[2]));
  }
  chair.add('satin','#343737',rod([x,.416,-.164],[x,.423,.163],.010,8));
  chair.add('satin','#353637',rod([x,.42,-.161],[x,.69,-.198],.009,8));
}
await chair.save('public/assets/office/dining_chair_black_nook.glb');

const table=prop('cafe_table_window');
// A thin, pale edge catches the light above a single dark stem and low round foot.
table.add('satin','#ebeae2',lathe([[0,.716],[.508,.716],[.536,.727],[.538,.736],[.534,.740],[0,.740]],64));
table.add('satin','#393a39',lathe([[0,0],[.291,0],[.296,.009],[.290,.019],[.127,.026],[.068,.033],[.055,.049],[.055,.691],[.124,.704],[.124,.715],[0,.715]],48));
await table.save('public/assets/office/cafe_table_window.glb');

const cabinet=prop('window_cabinet',{satin:{emissive:'#202227',roughness:.49}});
cabinet.add('matte','#303133',box(.977,.085,.513,.003).translate(0,.0425,-.007));
cabinet.add('satin','#424346',box(1,1.907,.527,.006).translate(0,1.035,-.01));
for (const side of [-1,1]) {
  cabinet.add('satin','#404144',box(.491,1.874,.018,.003).translate(side*.248,1.035,.259));
}
// The oblong inset straddles the meeting edges. A little round lock is visible below it.
for (const side of [-1,1]) {
  cabinet.add('matte','#28292a',box(.036,.174,.005,.002).translate(side*.028,1.098,.271));
  cabinet.add('satin','#494a4c',box(.008,.151,.009,.002).translate(side*.038,1.098,.275));
}
cabinet.add('metal','#a7a7a0',cyl(.012,.006,12).rotateX(Math.PI/2).translate(-.036,.973,.272));
await cabinet.save('public/assets/office/window_cabinet.glb');
