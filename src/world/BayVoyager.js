// Bay Voyager's 28-foot Northwind RIB at Pier 39. Length and capacity are
// published by the operator. Tube profile, beam and rig follow dockside photos.
import {beam} from './WaterfrontFixtures.js';
import {facadeLettering} from './FacadeLettering.js';

export function buildBayVoyager(batch,parent,frame,reverse,solid,glass){
  const yellow=solid('#ffce29'),rubber=solid('#343a3d'),hull=solid('#525e62');
  const alloy=solid('#b8bcb7'),seat=solid('#343c43'),grip=solid('#202b30'),cowl=solid('#667789');
  const water=-2.20,p=(u,h,d)=>frame.point(u,water+h,d);
  // Each station defines the center and radius of the longitudinal flotation
  // tube. It sweeps inward and rises above the chine as it rounds the bow.
  const stations=[[-4.27,1.02,.44,.12],[-4.03,1.03,.46,.28],[-3.62,1.06,.48,.31],
    [-2.3,1.08,.50,.32],[-.5,1.08,.51,.32],[1.45,1.02,.57,.32],
    [2.50,.86,.65,.32],[3.25,.62,.76,.31],[3.92,.32,.85,.30],[4.26,.03,.90,.18]];
  for(const side of [-1,1]){
    const ring=([u,d,h,r],angle)=>p(u,h+r*Math.sin(angle),side*(d+r*Math.cos(angle)));
    for(let i=1;i<stations.length;i++){
      const a=stations[i-1],b=stations[i];
      for(let j=0;j<24;j++){
        const t=j*Math.PI/12,next=t+Math.PI/12;
        const dark=(j>=22||j===0);
        batch.quad(dark?rubber:yellow,ring(a,t),ring(b,t),ring(b,next),ring(a,next));
        if(i===1||i===stations.length-1){
          const end=i===1?a:b;
          batch.triangle(yellow,ring(end,t),ring(end,next),p(end[0],end[2],side*end[1]));
        }
      }
      const chine=(s,k,h)=>p(s[0],s[2]+h,s[1]*k*side);
      batch.quad(hull,chine(a,1,-.13),chine(b,1,-.13),chine(b,.7,-.56),chine(a,.7,-.56));
      batch.quad(hull,chine(a,.7,-.56),chine(b,.7,-.56),p(b[0],-.30,0),p(a[0],-.30,0));
      batch.quad(alloy,chine(a,.96,.04),chine(b,.96,.04),p(b[0],b[2]+.04,0),p(a[0],a[2]+.04,0));
    }
  }
  // Molded jockey seats have a narrow saddle, back pad and a grab loop.
  // Small mooring eyes and moulded rubbing strips interrupt the tube surface.
  for(const sign of [-1,1]){
    for(const u of [-3.34,-1.82,-.20,1.24]){
      beam(batch,grip,p(u,.78,sign*1.16),p(u+.17,.79,sign*1.15),.055);
    }
  }
  const box=(m,u0,u1,y0,y1,d0,d1)=>frame.box(m,u0,u1,water+y0,water+y1,d0,d1);
  const rod=(a,b,size=.033)=>beam(batch,alloy,p(...a),p(...b),size);
  for(const u of [-1.84,-1.00,-.16,.68,1.52,2.36]){
    for(const d of [-.46,.46]){
      box(alloy,u-.19,u+.15,.53,.77,d-.14,d+.14);
      box(seat,u-.23,u+.20,.77,.86,d-.20,d+.20);
      box(seat,u-.24,u-.15,.84,1.17,d-.175,d+.175);
      for(const side of [-1,1])rod([u+.29,.60,d+side*.16],[u+.32,1.10,d+side*.16]);
      rod([u+.32,1.10,d-.16],[u+.32,1.10,d+.16]);
    }
  }
  box(alloy,-2.87,-2.34,.53,1.35,-.55,.55);
  batch.quad(glass,p(-2.37,1.35,-.52),p(-2.37,1.35,.52),p(-2.54,1.68,.52),p(-2.54,1.68,-.52));
  for(const d of [-.52,.52])rod([-2.37,1.35,d],[-2.54,1.68,d]);
  rod([-2.54,1.68,-.52],[-2.54,1.68,.52]);
  box(grip,-2.91,-2.82,1.13,1.32,-.34,.34);
  box(seat,-3.49,-3.09,.73,.90,-.44,.44);
  for(const d of [-.76,.76]){
    rod([-3.70,.54,d],[-3.41,2.26,d],.067);
    rod([-2.52,.55,d],[-2.98,2.26,d],.067);
    rod([-3.41,2.26,d],[-2.98,2.26,d],.067);
    rod([-3.61,1.04,d],[-2.83,1.65,d]);
  }
  box(alloy,-3.49,-2.91,2.26,2.36,-.81,.81);
  // Rounded outboard cowling and tapering leg aft of the transom.
  const engine=[[-4.45,.12,.59,.83],[-4.38,.25,.51,.96],[-4.13,.29,.47,1.02],[-3.87,.23,.58,.95],[-3.80,.12,.63,.83]];
  for(let i=1;i<engine.length;i++){
    const cap=([u,w,lo,hi],a)=>p(u,(lo+hi)/2+Math.sin(a)*(hi-lo)/2,w*Math.cos(a));
    for(let j=0;j<14;j++){
      const a=j*Math.PI/7,b=(j+1)*Math.PI/7;
      batch.quad(cowl,cap(engine[i-1],a),cap(engine[i],a),cap(engine[i],b),cap(engine[i-1],b));
    }
  }
  box(grip,-4.20,-4.11,-.21,.64,-.13,.13);
  box(alloy,-3.36,-3.20,2.36,2.50,-.18,.18);
  rod([-3.35,2.34,.64],[-3.40,3.05,.64],.024);
  for(const side of [frame,reverse]){
    facadeLettering(parent,side,'BAYVOYAGER.COM',.0,water+.684,1.39,2.15,.16,'#272b2d','Arial, sans-serif');
  }
  facadeLettering(parent,frame,'09',-2.60,water+1.04,.56,.39,.27,'#b5402c','Arial, sans-serif');
  facadeLettering(parent,reverse,'09',2.60,water+1.04,.56,.39,.27,'#b5402c','Arial, sans-serif');
}
