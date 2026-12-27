import {beam,finishPierTimber} from './WaterfrontFixtures.js';
import {pier39Courses} from './Pier39WestEntrance.js';

// Pier 39 Building D, OSM 128240133. The bridge view puts the ridge
// over the red entry hood, with a high window band on the lane pitch.
// Heights, bay divisions and the roof behind the frontage are estimates.
// Use the cafe's own axes, with the boardwalk at x=0, d decreasing inland.
export function buildPier39BuildingD(batch,wall,project,solid,ring,glass,display){
  const f=wall(project(ring[5]),project(ring[0]));
  const p=(x,y,d)=>f.point(x,y,d);
  const side=wall(project(ring[4]),project(ring[5]));
  const width=f.length,back=-side.length;
  const notch=Math.hypot(ring[1][0]-ring[2][0],ring[1][1]-ring[2][1]);
  const step=-Math.hypot(ring[0][0]-ring[1][0],ring[0][1]-ring[1][1]);
  const ridge=width/2,eave=6.38,peak=9.24;
  const line=x=>peak-Math.abs(x-ridge)*(peak-eave)/ridge;
  const shingles=pier39Courses(solid,f,true);
  const siding=solid('#b99a82'),batten=solid('#cfb69c'),beamWood=solid('#665044');
  finishPierTimber(f,siding,batten,beamWood);
  siding.emissive.set('#947f6e');
  batten.emissive.set('#ab9683');
  // Shade the board ends under the sloping rakes, continuing along
  // the side eaves. Both faces use the same local roof section.
  const [ox,,oz]=p(0,0,0);
  for(const mat of [siding,batten]){
    mat.onBeforeCompile=shader=>{
      shader.uniforms.shopAxis={value:[ox,oz,f.tx,f.tz]};
      shader.vertexShader='uniform vec4 shopAxis; varying float eaveGap;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>',`
          #include <begin_vertex>
          float across=dot(position.xz-shopAxis.xy,shopAxis.zw);
          eaveGap=${peak} - abs(across-${ridge})*${(peak-eave)/ridge} - position.y;
        `);
      shader.fragmentShader='varying float eaveGap;\n'+shader.fragmentShader.replace(
        '#include <opaque_fragment>', 'outgoingLight*=.35+.65*smoothstep(.14,1.10,abs(eaveGap));\n#include <opaque_fragment>');
    };
  }
  const trim=solid('#ecebe1');
  trim.emissive.set('#a4acb3');
  const shadow=solid('#43362f'),sash=solid('#e8e5dc');
  sash.emissive.set('#797a76');
  const blue=solid('#466170'),red=solid('#914736');

  // Fold the roof around the service notch. Carry a single ridge to
  // the far rake and close the underside of each projecting edge.
  function slope(a,b,near,far){
    const at=(x,d,h=0)=>p(x,line(x)+h,d);
    batch.quad(shingles,at(a,near),at(b,near),at(b,far),at(a,far));
    batch.quad(beamWood,at(a,near,-.15),at(b,near,-.15),at(b,far,-.15),at(a,far,-.15));
    for(const d of [near,far]){
      // Only the short rake beyond the step is exposed.
      if(d===step-.25 && near===d)continue;
      const start=d===step-.25?width-notch+.28:a;
      batch.quad(trim,at(start,d),at(b,d),at(b,d,-.15),at(start,d,-.15));
      beam(batch,shingles,at(start,d),at(b,d),.068);
    }
    const x=a===ridge?b:a;
    batch.quad(trim,at(x,near),at(x,far),at(x,far,-.15),at(x,near,-.15));
  }
  const lip=.51,tail=back-.27;
  slope(-.42,ridge,lip,tail);
  slope(ridge,width+.31,lip,step-.25);
  slope(ridge,width-notch+.28,step-.25,tail);
  beam(batch,shingles,p(ridge,peak,lip),p(ridge,peak,tail),.105);

  // Full-height boards continue through the triangle above the cafe.
  // Keep the original order window and both ground-level returns.
  f.panel(siding,0,width,3.41,eave);
  f.box(beamWood,0,width,3.35,3.42,-.15,-.018);
  batch.triangle(siding,p(0,eave,0),p(width,eave,0),p(ridge,peak,0));
  for(let i=0;i<=36;i++){
    const x=width*i/36;
    f.box(i%9===0?trim:batten,x-.031,x+.031,3.41,line(x)-.12,0,.049);
  }
  for(const x of [0,width]){
    beam(batch,shadow,p(x,eave-.21,.05),p(ridge,peak-.21,.05),.11);
  }
  // Shaded upper windows above the awning and behind the gallery.
  function lights(w,a,b,lo,hi,n,z){
    w.panel(glass,a,b,lo,hi,z+.012);
    for(const u of [a,b])w.box(trim,u-.062,u+.062,lo-.06,hi+.06,z,z+.14);
    for(let i=1;i<n;i++){
      const u=a+(b-a)*i/n;
      w.box(sash,u-.035,u+.035,lo,hi,z+.012,z+.088);
    }
    for(const y of [lo,hi])w.box(sash,a-.083,b+.083,y-.055,y+.055,z,z+.17);
    w.box(sash,a,b,hi-.46,hi-.42,z+.013,z+.08);
  }
  lights(f,1.34,3.44,4.32,5.94,3,.05);
  lights(f,9.08,11.42,4.25,5.92,3,.05);

  // The rear wall narrows at the service step. Keep the supports and
  // the recessed service panels entirely behind the surveyed edge.
  const service=pier39Courses(solid,f,false);
  service.color.set('#8a7161');
  service.emissive.set('#533f34');
  for(let i=0;i<4;i++){
    const w=wall(project(ring[i]),project(ring[i+1]));
    const bays=Math.max(1,Math.round(w.length/3.72));
    const high=line(width-notch);
    const top=i===2?high:eave;
    w.panel(service,0,w.length,.048,top,-.075);
    for(let j=0;j<=bays;j++){
      const x=w.length*j/bays;
      w.box(beamWood,Math.max(0,x-.082),Math.min(w.length,x+.082),.05,top-.10,-.10,0);
    }
    for(const h of [3.85,top-.36])w.box(siding,0,w.length,h,h+.16,-.092,-.006);
    if(i===1)batch.triangle(service,w.point(0,eave,0),w.point(w.length,eave,0),w.point(w.length,high,0));
    if(i===3){
      const apex=w.length-ridge;
      batch.quad(service,w.point(0,eave,0),w.point(0,high,0),w.point(apex,peak,0),w.point(w.length,eave,0));
    }
  }

  // Raised shed dormer. The cheeks die into the main slope and the
  // window group faces the opposite timber gallery across the lane.
  const near=-5.8,far=-12.4,face=.48,join=3.58;
  const cap=x=>8.76+(line(join)-8.76)*(x-face)/(join-face);
  const dormer=(x,d)=>p(x,cap(x),d);
  batch.quad(shingles,dormer(.04,near+.23),dormer(join,near+.23),
    dormer(join,far-.23),dormer(.04,far-.23));
  for(const d of [near,far]){
    batch.triangle(siding,p(face,line(face)-.02,d),dormer(face,d),dormer(join,d));
    beam(batch,trim,dormer(.04,d),dormer(join,d),.14);
  }
  f.box(siding,face,face+.11,line(face)-.04,cap(face),far,near);
  beam(batch,trim,dormer(.04,near+.23),dormer(.04,far-.23),.18);
  lights(side,far-back+.65,near-back-.65,6.91,8.34,6,-face+.04);
  for(const d of [near,far]){
    beam(batch,trim,p(face,line(face),d),dormer(face,d),.12);
  }

  // Recess the displays behind the head beam. The first five metres
  // wrap the existing kitchen wall, so that section stays outside it.
  const n=side.length;
  side.panel(siding,0,n,3.34,eave);
  for(let i=0;i<=64;i++){
    const u=n*i/64;
    side.box(batten,u-.027,u+.027,3.31,6.24,0,.046);
  }
  side.box(beamWood,0,n,3.089,3.34,-.14,.15);
  side.box(trim,0,n,6.07,6.22,-.07,.15);
  for(const [a,b,count] of [[0,6.95,2],[6.95,n-5.08,3],[n-5.08,n,2]]){
    const pitch=(b-a)/count;
    const z=b===n?.22:0;
    for(let i=0;i<count;i++){
      const left=a+i*pitch,right=left+pitch;
      const paint=b===n?blue:a===0?red:beamWood;
      side.box(paint,left,right,.07,.51,z-.24,z);
      side.box(paint,left,right,2.66,3.09,z-.24,z);
      for(const u of [left,right-.14])side.box(beamWood,u,u+.14,.48,2.68,z-.23,z+.035);
      side.panel(display,left+.13,right-.13,.5,2.67,z-.18);
      side.box(sash,left+.1,right-.1,.46,.55,z-.2,z+.04);
      side.box(beamWood,left+.12,right-.12,2.21,2.29,z-.2,z-.04);
      side.box(beamWood,left+pitch/2-.038,left+pitch/2+.038,.51,2.66,z-.2,z-.05);
      lights(side,left+.62,right-.62,4.08,5.69,2,.05);
    }
  }
  side.box(beamWood,n-5.19,n-5.04,.08,3.28,-.23,.24);
  side.box(trim,n-.15,n+.046,.065,6.24,-.028,.26);

  // Curved striped canopy below the dormer in the crossbridge view.
  // The lowest fold is 2.62 m above datum. No supports in the lane.
  const start=6.95,end=n-5.08;
  const curve=(u,t)=>side.point(u,2.83+.84*Math.cos(t),.05+1.13*Math.sin(t));
  const stripe=(end-start)/45;
  for(let i=0;i<45;i++){
    const a=start+stripe*i,b=a+stripe,cloth=i%2?trim:blue;
    for(let j=0;j<7;j++){
      const t=j*Math.PI/14,v=(j+1)*Math.PI/14;
      batch.quad(cloth,curve(a,t),curve(b,t),curve(b,v),curve(a,v));
    }
    side.panel(cloth,a,b,2.62,2.83,1.18);
  }
  for(const u of [start,end]){
    for(let j=0;j<7;j++){
      batch.triangle(blue,side.point(u,2.83,.05),curve(u,j*Math.PI/14),curve(u,(j+1)*Math.PI/14));
    }
  }
}
