import {pier39Courses} from './Pier39WestEntrance.js';
import {beam,finishPierTimber} from './WaterfrontFixtures.js';

// West boardwalk, between the blue stair building and the lane bend.
// SF Tourism Tips and TableAgent show the blue serving front under the
// bridge. The view across the deck (Travjoy) shows the dark pitched wing
// beyond the three blue peaks. Pitches, recesses and returns are estimates.
export function buildWestGallery(ring,shell,wall,xy,solid,glass,decking,cream){
  const start=ring[4],end=ring[11],f=wall(xy(start),xy(end)),L=f.length;
  const {batch}=f,p=(u,y,d)=>f.point(u,y,d);
  // Cut the old flat cap back to the ridge. The intervening survey points
  // deviate by less than a centimetre from this straight boardwalk edge.
  const depth=5.45;
  const inset=([x,z])=>[x+(end[1]-start[1])*depth/L,z-(end[0]-start[0])*depth/L];
  shell([...ring.slice(0,4),inset(start),inset(end),...ring.slice(12)],7.75,cream,[2]);

  const blue=pier39Courses(solid,f,false,true),dark=blue.clone();
  blue.color.set('#80a6bb');blue.emissive.set('#52687a');
  dark.color.set('#624439');dark.emissive.set('#312020');
  const tile=pier39Courses(solid,f,true),white=solid('#f4eee1'),shadow=solid('#30282a');
  const wood=solid('#997250'),lintel=solid('#60473b'),red=solid('#9c3b34');
  finishPierTimber(f,wood,lintel);
  white.emissive.set('#85837f');

  // Upper shops sit back from the inside guard. Carry planks to their
  // thresholds without moving the raised walk or the bridge junction.
  const step=5.27,split=17.68,deck=3.84;
  f.box(lintel,0,L,3.46,deck-.01,-1.35,.63);
  batch.quad(decking,p(0,deck,.58),p(L,deck,.58),p(L,deck,-1.34),p(0,deck,-1.34));
  const side=(mat,u,a,b,lo,hi)=>batch.quad(mat,p(u,lo,a),p(u,lo,b),p(u,hi,b),p(u,hi,a));
  function wing(a,b,setback,eave,peak,siding){
    const lip=setback+.47;
    const top=eave+(peak-eave)*(lip-setback)/(lip+depth);
    f.panel(siding,a,b,deck,top,setback);
    for(const u of [a,b]){
      f.box(white,u-.07,u+.07,deck,eave,setback-.03,setback+.11);
      // Close each rake all the way to the core, including the short
      // section over the eaves that is visible from the transverse walk.
      const x=u===0||u===L?u:u===a?u+.025:u-.025;
      batch.quad(siding,p(x,deck,setback),p(x,deck,-depth),p(x,peak,-depth),p(x,top,setback));
      batch.triangle(shadow,p(x,eave,setback),p(x,eave,lip),p(x,top,setback));
      beam(batch,white,p(u,eave,lip),p(u,peak,-depth),.125);
    }
    batch.quad(tile,p(a,eave,lip),p(b,eave,lip),p(b,peak,-depth),p(a,peak,-depth));
    f.box(white,a,b,eave-.16,eave+.02,setback-.035,lip);
    f.box(shadow,a,b,eave-.24,eave-.16,setback,setback+.26);
    f.box(shadow,a,b,peak-.025,peak+.055,-depth-.055,-depth+.08);
    f.panel(siding,a,b,7.75,peak,-depth);
  }
  wing(0,step,-.46,6.52,8.31,blue);
  wing(step,split,-1.23,6.58,8.67,dark);
  wing(split,L,-.53,7.08,8.95,dark);
  // Continue the tall stair parapet across the return to the old flat cap.
  f.box(blue,-.04,.04,6.53,7.75,-2.67,-.46);
  f.box(white,-.075,.075,7.73,7.81,-2.68,-.4);
  f.box(white,-.06,.06,6.52,7.78,-.52,-.37);
  side(dark,L,-depth,0,.05,deck);

  function sash(a,b,lo,hi,d,n,paint=white,pane=glass){
    f.panel(pane,a,b,lo,hi,d);
    for(let i=0;i<=n;i++){
      const u=a+(b-a)*i/n,w=i===0||i===n?.065:.029;
      f.box(paint,u-w,u+w,lo,hi,d-.025,d+.09);
    }
    f.box(white,a-.1,b+.1,lo-.09,lo+.028,d-.04,d+.18);
    f.box(paint,a-.065,b+.065,hi-.045,hi+.072,d-.04,d+.115);
    f.box(paint,a,b,hi-.52,hi-.476,d,d+.066);
  }
  sash(.41,2.8,4.55,6.04,-.42,3,red);
  sash(3.31,4.88,4.64,6.04,-.42,2);
  sash(5.68,7.58,4.46,6.07,-1.2,2);
  sash(13.17,14.9,4.46,6.07,-1.2,2);
  sash(15.64,17.21,4.46,6.07,-1.2,2);
  // Projecting upper window bay with a shallow shed roof.
  f.box(white,8.16,12.63,deck,6.07,-1.24,-.54);
  sash(8.36,12.43,4.15,5.92,-.51,4);
  batch.quad(tile,p(7.99,6.07,-.22),p(12.8,6.07,-.22),p(12.8,6.54,-1.24),p(7.99,6.54,-1.24));
  f.box(white,7.99,12.8,5.97,6.09,-1.24,-.22);
  sash(18.3,20.34,4.47,6.49,-.5,2);
  sash(21.06,L-.62,4.47,6.49,-.5,3);

  // Deep jambs and an inset glazed entry replace the flat display grid.
  // Keep the counter and all full-height arcade posts inside the margin
  // between the shop line and the west edge of the lower walk.
  const left=9.22,right=11.44;
  const clear=glass.clone(),amber=solid('#f8d9a5');
  clear.transparent=true;clear.opacity=.28;clear.depthWrite=false;
  amber.emissive.set('#efb974');
  f.panel(blue,0,5.66,.05,3.46);
  f.panel(blue,5.66,8.29,.05,1.05);
  f.panel(blue,5.66,8.29,2.66,3.46);
  f.panel(blue,8.29,left,.05,3.46);
  f.panel(blue,right,14.24,.05,3.46);
  f.panel(blue,left,right,2.64,3.46);
  side(blue,0,-2.67,0,.05,deck);
  for(const u of [left,right]){
    f.box(white,u-.088,u+.088,.06,2.72,-.04,.09);
  }
  f.box(white,left,right,2.54,2.72,-1.07,.095);
  f.box(wood,left,right,.04,.09,-1.1,.02);
  // Shallow display backs give the two glazed openings real parallax.
  // The serving counter and bay light are visible from across the lane.
  for(const [a,b,y,h] of [[5.66,8.29,1.05,2.66],[left,right,.08,2.54]]){
    for(const u of [a,b])side(lintel,u,-3.6,0,y,h);
    f.panel(shadow,a,b,y,h,-3.6);
    f.box(lintel,a,b,y-.05,y,-3.6,-.02);
    f.box(shadow,a,b,h,h+.05,-3.6,-.02);
    f.box(amber,a+.21,b-.21,h-.13,h-.065,-2.3,-2.09);
  }
  f.box(wood,5.68,8.27,1.06,1.4,-2.75,-2.11);
  f.box(cream,5.67,8.28,1.4,1.47,-2.82,-2.04);
  const daylight=solid('#aec6cc');
  daylight.emissive.set('#91acb7');
  f.panel(daylight,left+.25,right-.25,.85,2.26,-3.56);
  f.box(white,left+.24,right-.24,1.63,1.68,-3.57,-3.51);
  f.box(white,10.29,10.36,.85,2.26,-3.57,-3.51);
  f.box(wood,left,9.71,.08,1.06,-3.55,-1.59);
  f.box(cream,left,9.77,1.06,1.12,-3.56,-1.52);
  sash(left+.07,right-.07,.16,2.44,-1.04,2,white,clear);
  sash(.32,4.86,.72,2.71,.03,5);
  sash(5.66,8.29,1.05,2.66,.03,3,white,clear);
  f.box(wood,5.48,8.47,.96,1.075,-.02,.39);
  sash(11.99,13.52,.88,2.66,.03,2);
  f.box(white,0,14.24,2.74,2.87,-.03,.095);
  for(const [a,b] of [[0,left],[right,14.24]])f.box(white,a,b,.14,.26,-.04,.08);
  f.panel(dark,14.24,L,.05,3.46);
  for(const u of [14.6,17.94,21.27])sash(u,u+2.49,.55,2.88,.03,3);
  f.box(lintel,0,L,3.12,3.49,.36,.66);
  for(const u of [.14,5.24,8.8,14.19,17.62,20.69,L-.14]){
    f.box(wood,u-.105,u+.105,.05,3.16,.39,.6);
    for(const sign of [-1,1]){
      const tip=u+sign*.74;
      if(tip>0&&tip<L)beam(batch,wood,p(u,2.41,.498),p(tip,3.15,.498),.122);
    }
  }

  // Beneath the existing three gables the red striped canopy turns the
  // corner into the lane. Keep its outer hem above the window heads.
  const grill=wall(xy(ring[2]),xy(ring[3])),length=grill.length;
  grill.panel(dark,0,length,.05,.78,.03);
  grill.panel(dark,0,length,2.58,3.38,.03);
  grill.panel(shadow,0,length,.77,2.61,-1.67);
  grill.box(shadow,0,length,2.61,2.65,-1.69,.1);
  grill.box(wood,0,length,.71,1.04,-1.62,-.87);
  grill.box(cream,0,length,1.04,1.11,-1.62,-.79);
  grill.box(amber,.2,length-.2,2.32,2.4,-1.46,-1.32);
  grill.box(lintel,0,length,3.32,3.61,-.05,1.04);
  for(let i=0;i<3;i++){
    const a=i*length/3,b=(i+1)*length/3;
    grill.panel(clear,a+.15,b-.12,.78,2.61,.08);
    grill.box(lintel,a,a+.15,.78,2.61,-1.7,.03);
    grill.box(lintel,b-.14,b,.78,2.61,-1.7,.1);
    grill.box(wood,a+.07,b-.07,.68,.79,.04,.33);
    grill.box(lintel,a,a+.15,.05,3.32,.01,.22);
    grill.box(red,a+.15,b-.15,2.11,2.18,.07,.16);
  }
  grill.box(lintel,length-.15,length,.05,3.32,.11,.22);
  const stripes=59;
  for(let i=0;i<stripes;i++){
    const a=i*length/stripes,b=(i+1)*length/stripes;
    batch.quad(i%2?white:red,grill.point(a,3.27,.05),grill.point(b,3.27,.05),
      grill.point(b,2.91,1.26),grill.point(a,2.91,1.26));
  }
  grill.box(red,0,length,2.68,2.92,1.22,1.265);
  for(const u of [0,length])batch.triangle(red,grill.point(u,3.27,.05),
    grill.point(u,2.91,1.26),grill.point(u,2.91,.05));
}
