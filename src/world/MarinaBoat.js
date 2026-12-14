// Coordinates run aft to bow. Longitudinal and transverse offsets are fractions
// of length and beam; elevations are metres above the marina waterline.
import {beam} from './WaterfrontFixtures.js';

function boatCoordinates(frame,length,beamWidth){
  return (u,y,d)=>frame.point(u*length,-2.20+y,d*beamWidth);
}

function buildHull(batch,m,tint,at,sections){
  for(let i=1;i<sections.length;i++){
    const [a,wa,ha]=sections[i-1],[b,wb,hb]=sections[i];
    for(const side of [-1,1]){
      const A=(h,w)=>at(a,h,wa*side*w),B=(h,w)=>at(b,h,wb*side*w);
      batch.quad(m.hull,A(-.20,.68),B(-.20,.68),B(hb-.16,1),A(ha-.16,1));
      batch.quad(tint,A(ha-.16,1),B(hb-.16,1),B(hb-.10,1),A(ha-.10,1));
      batch.quad(m.hull,A(ha-.10,1),B(hb-.10,1),B(hb,1),A(ha,1));
    }
    batch.quad(m.deck,at(a,ha,-wa),at(b,hb,-wb),at(b,hb,wb),at(a,ha,wa));
  }
  const [stern,halfBeam,freeboard]=sections[0];
  batch.quad(m.hull,at(stern,-.20,-halfBeam*.68),at(stern,-.20,halfBeam*.68),
    at(stern,freeboard,halfBeam),at(stern,freeboard,-halfBeam));
}

export function mooredSailboat(batch,frame,m,length,tint,hood){
  const width=length*.31,water=-2.20;
  const at=boatCoordinates(frame,length,width);
  buildHull(batch,m,tint,at,[[-.47,.32,.73],[-.34,.47,.77],[-.06,.50,.79],
    [.20,.42,.85],[.39,.22,.97],[.50,.012,1.03]]);
  frame.box(m.hull,-.18*length,.2*length,water+.79,water+1.30,-width*.30,width*.30);
  for(const side of [-1,1])for(const x of [-.14,-.039,.063]){
    frame.panel(m.window,x*length,(x+.074)*length,water+.98,water+1.21,side*width*.302);
  }
  const h=length*1.18;
  beam(batch,m.mast,at(.065,1.27,0),at(.065,h,0),.083);
  beam(batch,tint,at(.065,2.12,0),at(-.31,2.07,0),.16);
  beam(batch,m.mast,at(.065,h*.57,-.29),at(.065,h*.57,.29),.046);
  for(const [u,d] of [[.47,0],[-.45,0],[-.07,-.46],[-.07,.46]])
    beam(batch,m.rig,at(.065,h-.12,0),at(u,.85,d),.017);
  if(hood){
    for(const d of [-.32,.32])beam(batch,m.mast,at(-.37,.8,d),at(-.31,2.11,d),.035);
    batch.quad(tint,at(-.43,2.04,-.34),at(-.23,2.16,-.34),at(-.23,2.16,.34),at(-.43,2.04,.34));
  }
}

// Flybridge cabin cruiser seen behind the park rail in the October 2013 photo.
// The length and equipment heights are estimated against the mapped mooring.
export function mooredCabinCruiser(batch,frame,m,length,canvas){
  const width=length*.32;
  const at=boatCoordinates(frame,length,width);
  const panel=(mat,...points)=>batch.quad(mat,...points.map(([u,h,d])=>at(u,h,d)));
  buildHull(batch,m,canvas,at,[[-.48,.40,1.04],[-.40,.49,1.08],[-.09,.50,1.17],
    [.16,.45,1.27],[.34,.33,1.42],[.45,.17,1.53],[.50,.007,1.56]]);

  // Taper the raised cabin and windshield together so both side windows rake
  // into the bow. Narrow strips of moulded fiberglass remain between panes.
  for(const side of [-1,1]){
    const lower=side*.415,upper=side*.325;
    panel(m.hull,[-.36,1.10,lower],[.26,1.31,lower],[.15,3.04,upper],[-.30,3.04,upper]);
    for(const [a,b] of [[-.34,-.17],[-.153,.012],[.030,.231]]){
      const top=u=>-.30+(u+.36)*.45/.62;
      const glassPoint=(u,fraction)=>[u+(top(u)-u)*fraction,
        1.31+(3.04-1.31)*fraction,(lower+(upper-lower)*fraction)+side*.016];
      panel(m.window,glassPoint(a,.18),glassPoint(b,.18),glassPoint(b,.91),glassPoint(a,.91));
    }
    panel(m.window,[.262,1.42,.404*side],[.262,1.42,.012*side],
      [.154,2.97,.012*side],[.154,2.97,.319*side]);
    panel(m.hull,[-.32,3.04,side*.36],[.18,3.04,side*.36],
      [.18,3.14,side*.36],[-.32,3.14,side*.36]);
    panel(m.hull,[-.285,3.13,side*.32],[-.22,3.13,side*.32],
      [-.084,4.48,side*.30],[-.11,4.48,side*.30]);
    beam(batch,m.mast,at(-.365,3.05,side*.32),at(-.235,4.45,side*.285),.040);
    beam(batch,m.mast,at(-.18,3.06,side*.32),at(-.235,4.45,side*.285),.035);
    for(const u of [.14,.27,.39])beam(batch,m.mast,at(u,1.39,side*(.54-.65*u)),
      at(u,1.95,side*(.54-.65*u)),.028);
    beam(batch,m.mast,at(.14,1.95,side*.449),at(.39,1.95,side*.287),.032);
    beam(batch,m.mast,at(.39,1.95,side*.287),at(.48,1.86,0),.032);
  }
  panel(m.deck,[-.32,3.14,-.36],[.18,3.14,-.36],[.18,3.14,.36],[-.32,3.14,.36]);
  for(const side of [-1,1]){
    panel(m.hull,[-.365,1.14,.415*side],[-.365,1.14,.368*side],
      [-.302,3.04,.286*side],[-.302,3.04,.325*side]);
    panel(m.window,[-.365,1.38,.367*side],[-.365,1.38,.009*side],
      [-.302,2.98,.009*side],[-.302,2.98,.286*side]);
  }
  beam(batch,m.mast,at(-.363,1.37,0),at(-.302,3.01,0),.040);
  // The console, wind deflector and paired upholstered seats stand above
  // the saloon roof. They show through the open sides of the canvas frame.
  panel(m.hull,[-.027,3.14,-.30],[-.027,3.14,.30],[.035,3.61,.265],[.035,3.61,-.265]);
  panel(m.deck,[.035,3.61,-.265],[.035,3.61,.265],[.12,3.58,.24],[.12,3.58,-.24]);
  panel(m.window,[.122,3.57,-.24],[.122,3.57,.24],[.083,3.86,.205],[.083,3.86,-.205]);
  for(const seat of [-.16,.16]){
    panel(canvas,[-.225,3.35,seat-.086],[-.142,3.35,seat-.086],
      [-.142,3.35,seat+.086],[-.225,3.35,seat+.086]);
    panel(canvas,[-.225,3.35,seat-.086],[-.225,3.35,seat+.086],
      [-.24,3.69,seat+.079],[-.24,3.69,seat-.079]);
  }
  // Sewn canvas over three bows with a shallow crown and a hanging valance.
  const bows=[[-.282,4.36,.264],[-.263,4.49,.289],[-.158,4.55,.298],[-.07,4.51,.289],[-.05,4.40,.269]];
  const canopyPoint=([u,h,w],across)=>[u,h+.13*(1-across*across),across*w];
  for(let i=1;i<bows.length;i++){
    const a=bows[i-1],b=bows[i];
    for(const side of [-1,1]){
      const A=canopyPoint(a,side),B=canopyPoint(b,side);
      for(let strip=0;strip<3;strip++){
        const near=side*strip/3,far=side*(strip+1)/3;
        panel(canvas,canopyPoint(a,near),canopyPoint(b,near),canopyPoint(b,far),canopyPoint(a,far));
      }
      panel(canvas,[A[0],A[1]-.30,A[2]], [B[0],B[1]-.30,B[2]],B,A);
    }
  }
  for(const bow of [bows[0],bows.at(-1)]){
    const [u,h,w]=bow;
    for(let strip=0;strip<6;strip++){
      const left=strip/3-1,right=(strip+1)/3-1;
      panel(canvas,[u,h-.28,left*w],[u,h-.28,right*w],canopyPoint(bow,right),canopyPoint(bow,left));
    }
  }
}
