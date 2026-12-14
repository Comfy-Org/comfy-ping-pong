// A moored auxiliary sailboat. Section widths and freeboard scale with the berth.
import {beam} from './WaterfrontFixtures.js';

export function mooredSailboat(batch,frame,m,length,tint,hood){
  const width=length*.31,water=-2.20;
  const at=(u,y,d)=>frame.point(u*length,water+y,d*width);
  const sections=[[-.47,.32,.73],[-.34,.47,.77],[-.06,.50,.79],[.20,.42,.85],[.39,.22,.97],[.50,.012,1.03]];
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
  batch.quad(m.hull,at(-.47,-.19,-.22),at(-.47,-.19,.22),at(-.47,.73,.32),at(-.47,.73,-.32));
  frame.box(m.hull,-.18*length,.2*length,water+.79,water+1.30,-width*.30,width*.30);
  for(const side of [-1,1])for(const x of [-.14,-.039,.063]){
    frame.panel(m.window,x*length,(x+.074)*length,water+.98,water+1.21,side*width*.302);
  }
  const h=length*1.18;
  beam(batch,m.mast,at(.065,1.27,0),at(.065,h,0),.083);
  beam(batch,tint,at(.065,2.12,0),at(-.31,2.07,0),.126);
  for(const [u,d] of [[.47,0],[-.45,0],[-.07,-.46],[-.07,.46]])
    beam(batch,m.rig,at(.065,h-.12,0),at(u,.85,d),.017);
  if(hood){
    for(const d of [-.32,.32])beam(batch,m.mast,at(-.37,.8,d),at(-.31,2.11,d),.035);
    batch.quad(tint,at(-.43,2.04,-.34),at(-.23,2.16,-.34),at(-.23,2.16,.34),at(-.43,2.04,.34));
  }
}
