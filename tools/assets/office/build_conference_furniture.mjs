// Conference furniture at 201 Spear. Estimated dimensions from the glass-corridor walkthrough.
import { prop, sheet, tube, cyl, rod, box, roundRect, column } from './kit.mjs';

const chair=prop('conference_office_chair_mesh',{alloy:{metalness:.43,roughness:.31}});
const saddle=(u,v)=> {
  const x=(u-.5)*.50, y=.435+.019*Math.pow(Math.abs(2*u-1),2)+.009*Math.cos(v*Math.PI*2);
  return [x,y,(.5-v)*.42];
};
const chest=(u,v)=> {
  const side=u*2-1;
  return [side*(.245+.009*Math.sin(v*Math.PI)-.015*v),.443+.478*v-.012*side*side,
    -.188-.09*v+.056*side*side+.024*Math.sin(v*Math.PI)];
};
chair.add('satin','#8f6043',sheet(saddle,16,10,.044));
chair.add('satin','#a47555',sheet(chest,18,14,.047),{
  shade:(x,y,z)=>.96+.035*Math.sin(y*17+x*3)+.022*Math.cos(x*20-y*11)
});
// Sewn side piping picks out the bend between the shoulder and the seat.
for(const edge of [.012,.988]){
  const seam=Array.from({length:9},(_,j)=>{
    const [x,y,z]=chest(edge,j/8);
    return [x+(edge<.5?-.003:.003),y,z-.018];
  });
  chair.add('satin','#87624b',tube(seam,.0028,5,14));
}
for(const side of [-1,1]) {
  // Tubular arms return under the seat. Open space is visible below the elbow.
  const x=side*.263;
  chair.add('alloy','#b9b6ae',tube([[x,.412,.136],[x,.422,.168],[x,.589,.167],[x,.628,.143],
    [x,.628,-.117],[x,.612,-.161],[x,.465,-.165]],.009,7,25));
  chair.add('satin','#82583f',tube([[x,.627,.093],[x,.632,.01],[x,.63,-.099]],.014,8,9));
}
chair.add('matte','#3e3831',box(.248,.047,.218,.009).translate(0,.39,-.018));
chair.add('alloy','#b1afa9',cyl(.025,.257,16).translate(0,.128,0));
chair.add('satin','#564f46',cyl(.042,.086,16).translate(0,.087,0));
for(let i=0;i<5;i++) {
  const a=i*2*Math.PI/5+.28, dx=Math.cos(a),dz=Math.sin(a);
  chair.add('alloy','#b7b5ae',rod([0,.144,0],[dx*.287,.080,dz*.287],.014,7));
  chair.add('alloy','#8e8c88',rod([dx*.287,.084,dz*.287],[dx*.288,.047,dz*.288],.009,7));
  for(const side of [-1,1]){
    const wheel=cyl(.028,.017,12).translate(0,-.0085,0).rotateZ(Math.PI/2).rotateY(-a);
    wheel.translate(dx*(.288+side*.012),.029,dz*(.288+side*.012));
    chair.add('matte','#393938',wheel);
  }
}
await chair.save('public/assets/office/conference_office_chair_mesh.glb');

const table=prop('dining_table_wood_conference',{veneer:{roughness:.38}});
// A shallow bullnose around one long top, carried by a recessed cable pedestal.
const outline=roundRect(-1.57,-.52,1.57,.52,.41,12);
table.add('veneer','#e7d8c6',column(outline,.707,.744,.009,3));
table.add('satin','#d0c9bd',column(roundRect(-.84,-.165,.84,.165,.074),.035,.709,.008,2));
for(const x of [-.56,.56]){
  table.add('satin','#aea79a',box(.002,.52,.001).translate(x,.377,.175));
  table.add('satin','#7a7872',box(.028,.082,.005,.002).translate(x+.052,.46,.177));
}
table.add('matte','#534e48',column(roundRect(-.8,-.143,.8,.143,.05),0,.044,.006,2));
await table.save('public/assets/office/dining_table_wood_conference.glb');

const consoleTray=prop('conference_table_connections');
// Only the silhouettes are legible through the glass. The ports and lead paths are estimated.
consoleTray.add('satin','#918d86',box(.39,.009,.129,.004).translate(0,.0045,0));
consoleTray.add('matte','#363634',box(.364,.003,.020,.001).translate(0,.010,-.038));
consoleTray.add('satin','#c3bcb0',box(.134,.057,.083,.006).translate(.065,.040,.023));
const face=box(.105,.074,.008,.003).rotateX(-.34).translate(-.118,.045,.014);
consoleTray.add('gloss','#333536',face);
consoleTray.add('matte','#514b42',tube([[.15,.014,-.041],[.139,.027,-.076],[.095,.012,-.109],[.018,.007,-.141],[-.008,.005,-.188]],.0031,6,16));
await consoleTray.save('public/assets/office/conference_table_connections.glb');
