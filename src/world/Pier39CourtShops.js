import {beam,finishPierTimber,pierGallerySpan} from './WaterfrontFixtures.js';
import {pier39Courses} from './Pier39WestEntrance.js';

// West side of the carousel court, in the market's boardwalk axes.
// The Fisherman's Wharf shopping view shows the paired sash and blue
// siding. The reverse view from Center Stage shows the covered landing.
// Roof breaks follow the aerial. Pitches and recess depths are estimates.
const outlineH=[[55.58,1.45],[55.63,12.75],[73.16,12.67],[73.16,8.87],
  [76.60,8.85],[76.59,3.64],[67.70,3.66],[67.72,1.41]];
const outlineJ=[[87.62,9.89],[100.24,9.88],[100.24,8.71],[107.81,8.71],
  [107.8,-.2],[105.8,-.2],[105.82,-3.17],[106.55,-3.18],[106.55,-10.17],
  [96.95,-10.17],[96.95,-11.34],[87.74,-11.33],[87.73,-3.46],[88.63,-3.45],
  [88.63,-.35],[87.62,-.35]];

export function buildCourtShops(front,wall,point,solid,glass,display){
  const {batch}=front,p=(u,y,d)=>front.point(u,y,d);
  const blue=solid('#7c8d9c'),board=solid('#92a2b0'),oak=solid('#926542');
  const dark=solid('#503b32'),white=solid('#eeeade'),sill=solid('#c3b7a2');
  const teal=solid('#246070'),wine=solid('#803f36'),slate=solid('#354557');
  finishPierTimber(front,blue,board,oak,dark);
  blue.emissive.set('#585e67');board.emissive.set('#646b73');
  white.emissive.set('#92918d');
  const shingles=pier39Courses(solid,front,true);
  const faces=ring=>ring.map(([u,d],i)=>wall(point(u,d),point(...ring[(i+1)%ring.length])));
  const H=faces(outlineH),J=faces(outlineJ);

  // Keep both pitches on one plane per side even where the eaves
  // step back. Close the thickness of the roof at the exposed rakes.
  function roof(ridge,peak,slope,runs){
    const top=d=>peak-slope*Math.abs(d-ridge);
    for(const [a,b,d,previous=ridge,next=ridge] of runs){
      const at=(x,z,drop=0)=>p(x,top(z)-drop,z);
      for(const [mat,t] of [[shingles,0],[dark,.15]]){
        batch.quad(mat,at(a,d,t),at(b,d,t),at(b,ridge,t),at(a,ridge,t));
      }
      batch.quad(white,at(a,d),at(b,d),at(b,d,.16),at(a,d,.16));
      for(const [x,end] of [[a,previous],[b,next]]){
        if(Math.abs(d-ridge)<=Math.abs(end-ridge))continue;
        batch.quad(white,at(x,d),at(x,end),at(x,end,.16),at(x,d,.16));
      }
    }
    return top;
  }
  const main=roof(7.05,8.53,.34,[
    [55.19,73.49,13.19],[55.19,68.06,1.04,7.05,3.28],[68.06,73.49,3.28,1.04],
  ]);
  const wing=roof(6.25,7.17,.41,[[73.16,76.97,9.25],[73.16,76.97,3.25]]);
  const hall=roof(-.48,9.57,.302,[
    [87.23,100.62,10.39,-.48,9.16],[100.62,108.16,9.16,10.39],
    [87.23,97.31,-11.68,-.48,-10.55],[97.31,108.16,-10.55,-11.68],
  ]);
  beam(batch,slate,p(55.19,8.53,7.05),p(73.49,8.53,7.05),.104);
  beam(batch,slate,p(73.16,7.17,6.25),p(76.97,7.17,6.25),.094);
  // Long raised strip between the two dark pitches above the landing.
  front.box(slate,87.58,107.85,9.28,9.92,-1.23,.27);
  front.box(sill,87.45,107.98,9.92,10.04,-1.36,.4);
  for(const d of [-1.24,.28]){
    front.panel(glass,87.72,107.71,9.45,9.86,d);
    for(let x=88.78;x<107.7;x+=1.22)front.box(slate,x-.036,x+.036,9.42,9.9,d-.03,d+.03);
  }

  // Cut the gables at the actual ridge, including the short returns
  // where the rear wall jogs. Board ends run up under the overhang.
  function clad(f,d0,d1,top,ridge,base=3.29,offset=0,battens=true){
    const n=f.length,height=x=>top(d0+(d1-d0)*x/n)-.09;
    const section=(a,b)=>batch.quad(blue,f.point(a,base,offset),f.point(b,base,offset),
      f.point(b,height(b),offset),f.point(a,height(a),offset));
    if((d0-ridge)*(d1-ridge)<0){
      const x=n*(ridge-d0)/(d1-d0);
      section(0,x);section(x,n);
    }else section(0,n);
    if(!battens)return;
    const count=Math.ceil(n/.304);
    for(let i=0;i<count;i++){
      const x=(i+.5)*n/count;
      f.box(board,x-.019,x+.019,base,height(x)-.035,offset,offset+.043);
    }
    for(const x of [.065,n-.065])f.box(white,x-.064,x+.064,base,height(x)-.065,offset,offset+.065);
  }
  function sash(f,x,bottom=4.02,offset=0){
    const a=x-.51,b=x+.51,y=bottom+1.78;
    f.box(dark,a,b,bottom,y,offset+.043,offset+.067);
    f.panel(glass,a+.064,b-.064,bottom+.065,y-.06,offset+.072);
    for(const v of [a,b])f.box(white,v-.044,v+.056,bottom,y,offset+.04,offset+.153);
    for(const v of [bottom,y])f.box(white,a-.058,b+.058,v-.05,v+.05,offset+.026,offset+.164);
    f.box(white,x-.021,x+.021,bottom,y,offset+.075,offset+.104);
    for(const v of [.64,1.07,1.42])f.box(white,a,b,bottom+v-.022,bottom+v+.022,offset+.075,offset+.11);
    f.box(sill,a-.09,b+.09,bottom-.108,bottom-.038,offset+.024,offset+.204);
  }
  // Glazing and paired doors sit behind structural posts. All the
  // threshold returns and display bases stay inside the wall line.
  function shops(f,cuts,paint,doors){
    const n=f.length;
    for(const x of [0,n])f.box(dark,x-.048,x+.048,.06,3.28,-.13,.042);
    f.box(dark,0,n,3.04,3.34,-.46,.105);
    f.box(oak,0,n,3.29,3.4,-.15,.14);
    for(let i=0;i<cuts.length-1;i++){
      const a=cuts[i],b=cuts[i+1],mid=(a+b)/2,door=doors.includes(i);
      const z=door ? -.61 : -.235,lo=door ? .13 : .48;
      const color=paint[i%paint.length];
      f.box(color,a,b,2.52,3.05,z-.05,.014);
      f.box(color,a,b,.055,lo,z-.055,-.016);
      f.panel(display,a,b,lo,2.53,z);
      for(const x of [a+.081,b-.081])f.box(dark,x-.081,x+.081,.055,2.54,z-.06,-.014);
      f.box(sill,a+.14,b-.14,lo-.052,lo+.022,z-.05,-.01);
      f.box(oak,a+.13,b-.13,2.13,2.205,z-.012,z+.085);
      f.box(oak,mid-.041,mid+.041,lo,2.53,z-.012,z+.08);
      if(door){
        // Paired, recessed leaves with a timber kick and clear transom.
        f.box(oak,a+.14,b-.14,lo,lo+.21,z,z+.06);
        for(const x of [a+.202,b-.202])f.box(oak,x-.045,x+.045,lo,2.2,z,z+.08);
        for(const x of [mid-.133,mid+.133])f.box(sill,x-.022,x+.022,.83,1.25,z,z+.13);
      }else{
        f.box(white,a+.13,b-.13,2.47,2.55,z,.015);
      }
    }
  }

  // A shallow shingled skirt shelters the landing and the shop below
  // the blue gable. Even the low fascia is above the pedestrian envelope.
  function skirt(f,a,b,top,lip,reach){
    const at=(x,y,d)=>f.point(x,y,d);
    for(const [mat,drop] of [[shingles,0],[dark,.11]]){
      batch.quad(mat,at(a,top-drop,0),at(b,top-drop,0),at(b,lip-drop,reach),at(a,lip-drop,reach));
    }
    f.box(white,a,b,lip-.136,lip,reach-.072,reach);
    for(const x of [a+.055,b-.055])beam(batch,dark,at(x,top-.065,0),at(x,lip-.065,reach),.125);
    const bays=Math.ceil((b-a)/1.1);
    for(let i=0;i<bays;i++){
      const x=a+(i+.5)*(b-a)/bays;
      beam(batch,oak,at(x,top-.15,0),at(x,lip-.15,reach-.04),.093);
    }
  }

  // H faces the sloping boardwalk joint just beyond the footbridge.
  for(const [i,f] of H.entries()){
    const a=outlineH[i][1],b=outlineH[(i+1)%outlineH.length][1];
    if(i===4||i===3){
      clad(f,a,b,wing,6.25);
    }else if(i===5){
      const split=point(73.16,3.65);
      clad(wall(point(...outlineH[5]),split),a,3.65,wing,6.25,.055,0,false);
      clad(wall(split,point(...outlineH[6])),3.65,b,main,7.05,.055,0,false);
    }else{
      clad(f,a,b,main,7.05,i>5 ? .055 : 3.29,0,i<6);
    }
  }
  // Close the tall end wall above the lower projecting wing.
  clad(wall(point(...outlineH[3]),point(73.16,3.65)),8.87,3.65,main,7.05,6.0);
  shops(H[0],[0,3.4,5.6,8.23,H[0].length],[wine],[1]);
  shops(H[1],[0,3.17,5.31,8.49,11.52,14.04,H[1].length],[teal,teal,teal,slate,slate,slate],[1,4]);
  for(const i of [2,3])shops(H[i],[0,H[i].length],[slate],[]);
  shops(H[4],[0,2.21,H[4].length],[wine],[0]);
  skirt(H[1],8.49,H[1].length,3.56,2.98,.93);
  for(const x of [2.2,4.85,6.13,9.2])sash(H[0],x);
  for(const x of [1.76,5.6,6.93,10.26,13.91,15.26])sash(H[1],x);
  sash(H[2],1.87);sash(H[3],1.65,3.91);
  for(const x of [1.78,3.42])sash(H[4],x,3.96);

  // J steps inward at the landing. The timber balcony is recessed
  // into that bay, leaving the carousel passage at its surveyed width.
  for(const [i,f] of J.entries()){
    const a=outlineJ[i][1],b=outlineJ[(i+1)%outlineJ.length][1];
    const inset=i===2 ? -1.82 : 0;
    const base=[0,2,15].includes(i) ? 3.29 : .055;
    clad(f,a+inset,b+inset,hall,-.48,base,inset,i<4||i>=14);
  }
  shops(J[15],[0,3.12,5.42,8.3,J[15].length],[dark],[1]);
  shops(J[0],[0,3.61,5.96,9.09,J[0].length],[dark,dark,teal,teal],[1]);
  shops(J[2],[0,2.62,4.91,J[2].length],[wine],[1]);
  for(const x of [1.71,3.34,7.35,9.04])sash(J[15],x);
  for(const x of [1.95,4.19,6.43,10.39])sash(J[0],x);
  const gallery=wall(point(100.24,7.8),point(107.81,7.8));
  pierGallerySpan(gallery,.91,[1],oak,dark);
  clad(wall(point(100.24,8.71),point(100.24,6.89)),8.71,6.89,hall,-.48);
  skirt(J[2],0,J[2].length,6.76,6.11,.93);
  for(const x of [.11,3.78,7.46])gallery.box(dark,x-.086,x+.086,3.41,6.66,.68,.86);
  gallery.box(dark,0,gallery.length,6.39,6.6,.64,.92);
  for(const x of [1.38,2.78,5.54])sash(J[2],x,3.94,-1.82);
}
