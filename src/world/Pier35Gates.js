import * as THREE from 'three';
import { turned } from './WaterfrontFixtures.js';

// The shelter view shows paired D pulls reaching beyond the latch stiles.
// Sweep the tube in a tilted plane, mirrored toward each leaf's glass.
// Estimated 112 mm lateral offset and 105 mm projection from the mounts.
function doorPull(w,m,x,side,shadeFace){
  const bend=.044,r=.016;
  const section=(y,run,angle)=>Array.from({length:8},(_,i)=>{
    const a=i*Math.PI/4,across=r*Math.cos(a),off=r*Math.sin(a);
    const t=run-off*Math.sin(angle);
    return w.point(x+.8*side*t+.6*across,y+off*Math.cos(angle),
      -.236+.6*t-.8*side*across);
  });
  const socket=(y,sign)=>Array.from({length:8},(_,i)=>{
    const a=i*Math.PI/4;
    return w.point(x+r*Math.cos(a),y+sign*r*Math.sin(a),-.26);
  });
  const rings=[socket(.89,1),section(.89,0,0)];
  for(const [y,first] of [[.89+bend,0],[1.18-bend,Math.PI/2]]){
    for(let i=0;i<=3;i++){
      const a=first+i*Math.PI/6;
      rings.push(section(y-bend*Math.cos(a),.096+bend*Math.sin(a),a));
    }
  }
  rings.push(section(1.18,0,Math.PI),socket(1.18,-1));
  for(let j=1;j<rings.length;j++){
    const a=rings[j-1],b=rings[j];
    for(let i=0;i<8;i++){
      const next=(i+1)%8;
      w.batch.quad(m.lip,a[i],a[next],b[next],b[i]);
    }
  }
  // Return the pull plate onto the stile at both ends. The centre of
  // the face stays flush with the backs of the roses.
  sill(w,x-.032,x+.032,-.28,[
    [.843,0,m.iron],[.853,.011,m.trim],[.862,.014,m.lip],
    [1.208,.014,m.trim],[1.217,.011,m.reveal],[1.227,0],
  ],m.reveal);
  shadeFace(x,1.025,-.278,.029,.184,.018,.49);
  // Chamfered mounting roses meet the tube at its full diameter.
  shadeFace(x+side*.023,1.018,-.265,.014,.13,.024,.32);
  function rose(y,lock=false){
    shadeFace(x,y-.005,-.265,.021,.021,.019,.65);
    const rim=(i,r,d)=>w.point(x+r*Math.cos(i*Math.PI/4),y+r*Math.sin(i*Math.PI/4),d);
    for(let i=0;i<8;i++){
      const band=(mat,r,d,t,z)=>w.batch.quad(mat,rim(i,r,d),rim(i+1,r,d),rim(i+1,t,z),rim(i,t,z));
      band(m.iron,.029,-.267,.029,-.261);
      band(m.trim,.029,-.261,.025,-.255);
      if(lock){
        band(m.iron,.025,-.255,.019,-.255);
        band(m.lip,.019,-.255,.017,-.248);
        w.batch.triangle(m.trim,w.point(x,y,-.248),rim(i,.017,-.248),rim(i+1,.017,-.248));
      }else band(m.reveal,.025,-.255,.016,-.255);
    }
  }
  rose(.89);
  rose(1.18);
  // One inset cylinder per pair, clear of the swept pull.
  if(side>0){
    rose(1.035,true);
    w.panel(m.iron,x-.0025,x+.0025,1.025,1.045,-.247);
  }
}

// Folded sections, specified as [height, streetward offset, finish to next fold].
// Most end cuts tuck into adjacent jambs. Cap exposed sections using
// the same profile so the open folds do not show from along the walk.
function sill(w,a,b,d,profile,cap=null){
  const at=(x,[y,z])=>w.point(x,y,d+z);
  for(let i=1;i<profile.length;i++){
    const p=profile[i-1],q=profile[i];
    w.batch.quad(p[2],at(a,p),at(b,p),at(b,q),at(a,q));
  }
  if(cap){
    const outline=profile.map(([y,z])=>new THREE.Vector2(y,z));
    for(const [i,j,k] of THREE.ShapeUtils.triangulateShape(outline,[])){
      w.batch.triangle(cap,at(a,profile[k]),at(a,profile[j]),at(a,profile[i]));
      w.batch.triangle(cap,at(b,profile[i]),at(b,profile[j]),at(b,profile[k]));
    }
  }
}

// The pivot sits just proud of the jamb cover. Leave a narrow dark joint
// between the two cast halves, with the back of the barrel in the mounting leaf.
function hingeBarrel(w,m,x,y){
  w.box(m.reveal,x-.025,x+.025,y-.069,y+.069,-.28,-.246);
  w.box(m.iron,x-.012,x+.012,y-.008,y+.008,-.249,-.229);
  const arc=(i,h)=>w.point(x+.016*Math.cos(i*Math.PI/6),h,-.237+.016*Math.sin(i*Math.PI/6));
  for(const h of [y-.061,y+.003]){
    const top=h+.058;
    for(let i=-1;i<7;i++){
      w.batch.quad(m.lip,arc(i,h),arc(i+1,h),arc(i+1,top),arc(i,top));
      if(i>-1){
        w.batch.triangle(m.trim,arc(-1,top),arc(i,top),arc(i+1,top));
        w.batch.triangle(m.reveal,arc(-1,h),arc(i+1,h),arc(i,h));
      }
    }
  }
}

// The March 2026 shelter view shows fixed aluminum fillers below the
// full-width transom. Keep the glass, hinges and sill on the same pitch.
export function passengerDoorSpan(left,right){
  const inset=(right-left)*.104;
  return [left+inset,right-inset];
}

// Seat each fixed post in a folded shoe. The sloping toe bridges the
// ribbed thresholds on either side. Sections under the doors are estimates.
function postShoe(w,m,l,r,footShade,shadeFace){
  const x=(l+r)/2,half=(r-l)/2;
  w.box(m.entryShade,l-.020,r+.020,.056,.075,-.29,-.154);
  w.box(m.iron,l,r,.075,.156,-.25,-.211);
  sill(w,l-.013,r+.013,-.25,[
    [.073,.092,m.reveal],[.082,.083,m.lip],[.093,.058,m.reveal],
    [.098,.058,m.lip],[.098,.045,m.reveal],[.154,.045,m.lip],
    [.171,.038,m.trim],[.178,.018,m.reveal],[.178,0],
  ],m.reveal);
  shadeFace(x,.175,-.231,half-.006,.006,.018,.55);
  footShade(x,-.154,half+.020,.076,.58);
}

// A smooth strike interrupts the tread under each meeting stile. Stop
// both runs against the strike and close the ends above the bedding strip.
function doorThreshold(w,m,mid,half,footShade){
  const tread=[
    [.056,0,m.iron],[.09,0,m.lip],[.09,.03,m.reveal],[.077,.043,m.iron],
    [.077,.052,m.lip],[.085,.059,m.trim],[.085,.067,m.reveal],
    [.073,.076,m.iron],[.073,.085,m.lip],[.081,.092,m.trim],
    [.081,.10,m.reveal],[.065,.123,m.iron],[.056,.123],
  ];
  for(const [l,r] of [[mid-half,mid-.078],[mid+.078,mid+half]]){
    sill(w,l,r,-.29,tread,m.reveal);
  }
  sill(w,mid-.078,mid+.078,-.29,[
    [.056,0,m.iron],[.09,0,m.reveal],[.09,.018,m.lip],
    [.087,.09,m.reveal],[.066,.127,m.iron],[.056,.127],
  ],m.iron);
  w.box(m.iron,mid-.024,mid+.024,.087,.091,-.265,-.228);
  footShade(mid,-.163,.078,.068,.53);
}

// Three pairs under the transom lights. Extrusions and hinge positions
// are estimates from the closed leaves in the street photos.
function passengerDoors(w,m,footShade,guardShade,shadeFace,outerLeft,outerRight){
  const [left,right]=passengerDoorSpan(outerLeft,outerRight);
  // The shelter view shows a narrow light above each fixed panel.
  // Return the side panels behind the cast feet (estimated 21 cm reveal).
  for(const [a,b,post] of [[outerLeft+.09,left,left],[right,outerRight-.09,right]]){
    w.box(m.iron,a,b,.056,2.38,-.54,-.50);
    w.box(m.lip,a+.036,b-.036,.17,2.30,-.503,-.477);
    sill(w,a,b,-.50,[
      [.056,0,m.iron],[.056,.033,m.reveal],[.112,.033,m.lip],
      [.122,.041,m.lip],[.154,.041,m.trim],[.164,0],
    ]);
    for(const x of [a+.016,b-.016]){
      w.box(m.reveal,x-.016,x+.016,.164,2.34,-.50,-.293);
      w.box(m.lip,x-.016,x+.016,.164,2.34,-.293,-.267);
      shadeFace(x,1.23,-.474,.015,1.06,.058,.48);
    }
    footShade((a+b)/2,-.459,(b-a)/2,.08);
    for(const [lo,hi] of [[2.78,5.20],[5.27,7.46]]){
      w.box(m.entryShade,post-.048,post+.048,lo,hi,-.421,-.364);
      w.box(m.lip,post-.033,post+.033,lo,hi,-.365,-.301);
      w.panel(m.trim,post-.028,post+.028,lo,hi,-.298);
    }
  }
  w.box(m.reveal,outerLeft,outerRight,2.30,2.38,-.432,-.301);
  sill(w,outerLeft,outerRight,-.25,[
    [2.376,0,m.iron],[2.384,.035,m.lip],[2.403,.035,m.trim],[2.414,0],
  ]);
  // The shelter photograph shows a flared cast guard at the right jamb.
  // Mirror it at the obscured end. The flanges stay behind the wall plane.
  // Keep the entire foot inside the reveal. Cast bead and flange
  // sections are estimates. The collars share the guard's tapered body.
  const setback=.30;
  for(const station of [outerLeft+setback,outerRight-setback]){
    const [x,,z]=w.point(station,0,-.24);
    turned(w.batch,m.iron,x,z,[
      [.056,.220],[.088,.220],[.099,.214],[.099,.184],[.139,.175],
      [.228,.139],[.293,.116],[.34,.111],[.412,.111],
      [.433,.135],[.449,.145],[.478,.145],[.497,.136],[.519,.091],[.527,0],
    ]);
    turned(w.batch,m.frame,x,z,[[.113,.183],[.132,.183],[.141,.174]]);
    turned(w.batch,m.frame,x,z,[[.393,.112],[.398,.121],[.413,.121],[.419,.116]]);
    // Eight cast ribs follow the change in taper. Sink their edges
    // into the body and die the crests into the upper collar.
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,c=Math.cos(a),s=Math.sin(a);
      const rib=(y,r,h)=>[x+c*r-s*h,y,z+s*r+c*h];
      const rows=[[.138,.175,.013],[.228,.139,.013],[.293,.116,.011],[.34,.111,.009],[.395,.111,.003]];
      for(let j=1;j<rows.length;j++){
        const section=([y,r,rise])=>[rib(y,r-.004,-.016),rib(y,r+rise,0),rib(y,r-.004,.016)];
        const lo=section(rows[j-1]),hi=section(rows[j]);
        w.batch.quad(m.frame,lo[0],hi[0],hi[1],lo[1]);
        w.batch.quad(m.iron,lo[1],hi[1],hi[2],lo[2]);
      }
      if(i%2){
        const u=x+c*.199,v=z+s*.199;
        turned(w.batch,m.iron,u,v,[[.098,.018],[.103,.018],[.103,.013]],10);
        turned(w.batch,m.frame,u,v,[[.103,.014],[.119,.014],[.122,.011],[.122,0]],6);
      }
    }
    guardShade(station,-.24,setback);
  }
  const pitch=(right-left)/6;
  w.box(m.iron,left,right,.056,.09,-.42,-.262);
  // Three folded head covers tuck under the drip. Leave the sliding
  // joint at each intermediate post visible from below.
  for(let i=0;i<3;i++){
    const a=left+2*i*pitch,b=a+2*pitch;
    sill(w,a+.005,b-.005,-.307,[
      [2.312,0,m.iron],[2.312,.062,m.reveal],[2.321,.072,m.lip],
      [2.365,.072,m.trim],[2.375,.058,m.lip],[2.375,0],
    ],m.reveal);
    shadeFace((a+b)/2,2.30,-.276,pitch-.048,.009,.046,.49);
  }
  for(let j=0;j<=6;j++){
    const x=left+j*pitch;
    w.box(m.iron,Math.max(left,x-.012),Math.min(right,x+.012),.08,2.31,-.394,-.307);
    if(j%2)continue;
    // A fixed post between pairs, with a dark toe and a projecting cover.
    const l=Math.max(left,x-.044),r=Math.min(right,x+.044);
    w.box(m.reveal,l,r,.057,2.328,-.32,-.25);
    // Recess the cover between the hinges. The two folded edges
    // catch a narrow highlight as the viewer passes the door pair.
    w.box(m.lip,l+.009,r-.009,.135,2.308,-.25,-.232);
    for(const [u,side] of [[l,1],[r,-1]]){
      const fold=(y,t)=>w.point(u+side*(.003+.006*t),y,-.249+.017*t);
      w.batch.quad(m.trim,fold(.174,0),fold(.174,1),fold(2.308,1),fold(2.308,0));
    }
    postShoe(w,m,l,r,footShade,shadeFace);
    if(j<6)doorThreshold(w,m,x+pitch,pitch-.062,footShade);
  }
  for(let j=0;j<6;j++){
    const a=left+j*pitch+.008,b=a+pitch-.016;
    const latch=j%2?a+.048:b-.048,hinge=j%2?b-.045:a+.045;
    const l=a+.096,r=b-.096;
    w.box(m.lip,l,r,.09,.269,-.407,-.29);
    w.box(m.lip,l,r,2.183,2.30,-.41,-.286);
    // Fold the kick rail over a dark sweep. Stop the metal short of
    // both stiles so that each leaf reads separately above the sill.
    sill(w,l,r,-.29,[
      [.092,0,m.iron],[.092,.012,m.iron],[.114,.012,m.reveal],
      [.122,.022,m.lip],[.231,.022,m.trim],[.243,.012,m.reveal],[.243,0],
    ],m.reveal);
    for(const u of [l+.016,r-.016])
      w.box(m.reveal,u-.008,u+.008,.122,.235,-.29,-.265);
    shadeFace((l+r)/2,.106,-.276,(r-l)/2,.008,.014,.56);
    // Recess the rubber sweep behind the kick rail. Carry a narrow
    // strip of shade along the base under each leaf.
    w.box(m.entryShade,l,r,.09,.113,-.289,-.273);
    shadeFace((l+r)/2,.128,-.267,(r-l)/2-.012,.004,.016,.33);
    footShade((l+r)/2,-.167,(r-l)/2,.082,.54);
    // Recessed rubber seals behind the sloping faces of the glazing beads.
    for(const [x,side] of [[l,1],[r,-1]]){
      w.box(m.lip,Math.min(x,x-side*.096),Math.max(x,x-side*.096),.09,2.30,-.42,-.279);
      const edge=x+side*.019;
      w.box(m.entryShade,Math.min(x,edge),Math.max(x,edge),.269,2.183,-.407,-.342);
      const bead=(y,t)=>w.point(x+t*side*.013,y,-.279-t*.055);
      w.batch.quad(m.trim,bead(.269,0),bead(.269,1),bead(2.183,1),bead(2.183,0));
    }
    for(const [y,side] of [[.269,1],[2.183,-1]]){
      w.box(m.entryShade,l+.019,r-.019,Math.min(y,y+side*.02),Math.max(y,y+side*.02),-.408,-.342);
      w.batch.quad(side>0?m.trim:m.reveal,w.point(l,y,-.29),w.point(r,y,-.29),
        w.point(r,y+side*.014,-.334),w.point(l,y+side*.014,-.334));
    }
    // Plain white bands on the two outside lights, behind the glazing
    // beads and clear of the angled panes. Height estimated from the pulls.
    if(j===0||j===5)w.panel(m.trim,l+.019,r-.019,1.435,1.74,-.382);
    // Separate pivot knuckles at the jambs and a push bar inside each leaf.
    for(const y of [.34,1.19,2.08]){
      shadeFace(hinge,y-.008,-.278,.022,.066,.022,.52);
      hingeBarrel(w,m,hinge,y);
    }
    // Separate the moving pad from the fixed end housings. The
    // passenger view shows these as a continuous line behind the pulls.
    w.box(m.iron,l-.03,r+.03,.934,1.059,-.535,-.467);
    sill(w,l+.068,r-.068,-.467,[
      [.941,0,m.iron],[.947,.021,m.reveal],[.962,.033,m.lip],
      [1.023,.033,m.trim],[1.039,.025,m.reveal],[1.05,0],
    ],m.reveal);
    for(const x of [l,r]){
      w.box(m.reveal,x-.049,x+.049,.925,1.066,-.54,-.403);
      w.box(m.iron,x-.058,x+.058,.94,1.052,-.47,-.425);
      w.box(m.lip,x-.042,x+.042,.951,1.041,-.425,-.419);
    }
    // Short overhead closer and its recessed slide rail behind the glass.
    const end=hinge+(j%2?-.36:.36);
    w.box(m.iron,l,r,2.137,2.18,-.50,-.423);
    w.box(m.reveal,Math.min(hinge,end),Math.max(hinge,end),2.087,2.174,-.56,-.473);
    w.box(m.lip,end-.023,end+.023,2.112,2.164,-.477,-.423);
    doorPull(w,m,latch,j%2?1:-1,shadeFace);
  }
}

// Port historic district survey §7, p.98: two rolling curtains separated
// by a steel beam, sheet-metal transom, wood lights and a former rail gate.
// Profiles, slat pitch and shading are estimates from the 2015 Morales
// photograph and the March 2026 streetcar shelter view.
export function buildPier35Gates(portico,wing,parent,m,glass,concrete,solid,half,north,south){
  // The centre and wing gates share a mesh but have different wall origins.
  let w=portico;
  const steel=solid('#979994',.48), dark=solid('#363c40',.64);
  const iron=m.iron;
  const sheet=[],tints=[],folds=[],indices=[],shade=[],opacity=[];
  // Soft contact on a vertical receiver. The core sits under the fitting,
  // with the outer four strips fading into the existing gate shade batch.
  function shadeFace(x,y,d,halfWidth,halfHeight,fade,alpha){
    const vertex=(i,t)=>{
      const u=(i===0||i===3?-1:1)*(halfWidth+t*fade);
      const v=(i<2?-1:1)*(halfHeight+t*fade);
      shade.push(...w.point(x+u,y+v,d));
      opacity.push(.014,.019,.027,alpha*(1-t));
    };
    for(const i of [0,1,2,0,2,3])vertex(i,0);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      vertex(i,0);vertex(i,1);vertex(j,1);
      vertex(i,0);vertex(j,1);vertex(j,0);
    }
  }
  // Shallow hex heads on the guide webs and on the bottom angle.
  function bolt(x,y,d,r){
    const corner=(i,z,scale=1)=>w.point(x+r*scale*Math.cos(i*Math.PI/3),y+r*scale*Math.sin(i*Math.PI/3),z);
    const center=w.point(x,y,d+.012);
    for(let i=0;i<6;i++){
      const a=corner(i,d+.012,.83),b=corner(i+1,d+.012,.83);
      w.batch.quad(dark,corner(i,d),corner(i+1,d),b,a);
      w.batch.triangle(m.lip,center,a,b);
    }
  }
  // The rail bears against the curtain through a turned-back angle.
  // Use the same fastener pitch for its seats and the lift brackets.
  function railSeat(x,d){
    shadeFace(x,.167,d+.055,.019,.017,.017,.68);
    const ring=(i,r,z)=>w.point(x+r*Math.cos(i*Math.PI/5),.173+r*Math.sin(i*Math.PI/5),d+z);
    for(let i=0;i<10;i++){
      w.batch.quad(steel,ring(i,.024,.054),ring(i+1,.024,.054),
        ring(i+1,.020,.062),ring(i,.020,.062));
      w.batch.triangle(iron,w.point(x,.173,d+.062),ring(i,.020,.062),ring(i+1,.020,.062));
    }
    bolt(x,.173,d+.062,.015);
  }
  // Estimated bottom bolts slide towards the fixed jambs. The two
  // folded straps stand off the rail so the bar reads in silhouette.
  function slideBolt(x,side,d){
    const span=(l,r)=>side>0?[x+l,x+r]:[x-r,x-l];
    const center=x+side*.322;
    shadeFace(center,.167,d+.055,.21,.031,.022,.68);
    w.box(dark,...span(.112,.532),.14,.202,d+.054,d+.069);
    w.box(steel,...span(.118,.526),.145,.198,d+.069,d+.077);
    for(const t of [.137,.506])bolt(x+side*t,.172,d+.077,.012);
    shadeFace(x+side*.298,.16,d+.078,.172,.009,.012,.61);
    sill(w,...span(.094,.473),d,[
      [.158,.096,iron],[.158,.112,dark],[.164,.119,steel],
      [.182,.119,m.lip],[.188,.112,iron],[.188,.096,iron],[.158,.096],
    ],iron);
    for(const t of [.191,.365]){
      shadeFace(x+side*t,.169,d+.078,.027,.026,.014,.65);
      sill(w,...span(t-.025,t+.025),d,[
        [.143,.077,iron],[.143,.119,steel],[.154,.134,m.trim],
        [.189,.134,m.lip],[.2,.119,steel],[.2,.077],
      ],iron);
    }
    // Short bent tab, tucked behind the adjacent lift angle's nose.
    sill(w,...span(.427,.467),d,[
      [.16,.116,iron],[.16,.154,dark],[.139,.164,steel],
      [.143,.178,m.lip],[.185,.167,steel],[.185,.116],
    ],iron);
    footShade(center,d+.165,.15,.105,.56);
  }
  // One continuous rolled section per curtain. Darken the underside of
  // each interlock and the strips shielded by the tracks and headbox.
  const profile=[[0,0,.38],[.16,.016,.93],[.87,.020,1],[1,0,.38]];
  function curtain(a,b,head,d,count,{left=true,right=true}={}){
    const bottom=.225, pitch=(head-bottom)/count;
    const span=b-a;
    const stations=[a,a+.09,a+.33,a+.26*span,a+.61*span,b-.33,b-.09,b];
    const light=[.22,.54,.84,1,.92,.78,.51,.22];
    for(let i=0;i<count;i++){
      const y=bottom+pitch*i;
      const exposure=(.94+.038*Math.sin(13.7*i+3*a))*
        (1-.48*Math.exp((y-head)/.26)-.35*Math.exp((bottom-y)/.20));
      for(let k=1;k<profile.length;k++){
        // Share vertices along the fold, but leave a hard normal at its edge.
        const start=sheet.length/3;
        for(let j=0;j<stations.length;j++){
          for(let h=k-1;h<=k;h++){
            const [v,offset,brightness]=profile[h];
            sheet.push(...w.point(stations[j],y+pitch*v,d+offset));
            const l=exposure*light[j];
            tints.push(l,l,l);
            folds.push(i+v,brightness);
          }
          if(j){
            const q=start+2*j;
            indices.push(q-2,q,q+1,q-2,q+1,q-1);
          }
        }
      }
    }
    // Rubber skirt, rolled bottom angle and its continuous return.
    w.box(dark,a,b,.056,.117,d-.015,d+.042);
    w.box(iron,a,b,.105,bottom,d-.014,d+.054);
    sill(w,a,b,d,[
      [.105,.05,dark],[.109,.07,steel],[.118,.081,m.lip],
      [.131,.081,steel],[.139,.067,iron],[.139,.054],
    ]);
    sill(w,a,b,d,[
      [.203,.054,dark],[.212,.068,steel],[.23,.068,m.lip],
      [.245,.032,iron],[.25,.008],
    ]);
    // Galvanized receiver under the rubber skirt. Stop at the bearing plates.
    sill(w,a+.04,b-.04,d,[
      [.094,.04,steel],[.089,.072,iron],[.076,.079,dark],
      [.076,.112,steel],[.087,.121,steel],[.087,.143,iron],[.056,.164],
    ]);
    // Formed lift angles in pairs on the bottom rail. Their span and
    // centres are estimated. Keep the ends between the rail fasteners.
    const intervals=Math.max(1,Math.round((b-a-.56)/.62));
    const step=(b-a-.56)/intervals;
    for(const i of [1,intervals-2]){
      const x=a+.28+(i+.5)*step;
      // Fold back the outer edge to form a stiff toe. The two end
      // gussets sit on the plate, with the grasping space left open.
      shadeFace(x,.215,d+.021,.181,.083,.039,.46);
      w.box(dark,x-.195,x+.195,.128,.315,d+.048,d+.076);
      w.box(steel,x-.184,x+.184,.136,.304,d+.076,d+.087);
      shadeFace(x,.185,d+.088,.158,.026,.027,.73);
      sill(w,x-.18,x+.18,d,[
        [.213,.087,iron],[.186,.161,dark],[.186,.185,steel],
        [.21,.185,m.lip],[.221,.173,steel],[.221,.161,steel],[.229,.087],
      ],iron);
      for(const side of [-1,1]){
        const u=x+side*.146;
        shadeFace(u,.259,d+.088,.016,.016,.012,.68);
        bolt(u,.268,d+.087,.016);
        const gusset=t=>[w.point(t,.143,d+.087),w.point(t,.216,d+.087),w.point(t,.19,d+.16)];
        const a=gusset(u-.007),b=gusset(u+.007);
        w.batch.triangle(iron,...a);
        w.batch.triangle(iron,...b);
        w.batch.quad(steel,a[0],b[0],b[2],a[2]);
      }
      // The projection of the grip reaches across the recessed
      // receiver before fading on the pavement below the gussets.
      for(const side of [-1,1]){
        const u=x+side*.146;
        footShade(u,d+.161,.03,.065,.38);
      }
      footShade(x,d+.185,.18,.125,.75);
    }
    // A bolt replaces the end fastener only at a fixed guide.
    if(left)slideBolt(a,1,d);
    if(right)slideBolt(b,-1,d);
    for(let i=left?1:0;i<=(right?intervals-1:intervals);i++)railSeat(a+.28+i*step,d);
  }
  function track(x,d,top){
    w.box(dark,x-.092,x+.092,.058,top,d-.046,d+.043);
    w.box(steel,x-.074,x+.074,.07,top,d+.041,d+.062);
    for(const side of [-1,1]){
      const u=x+side*.064;
      w.box(iron,u-.012,u+.012,.07,top,d+.062,d+.112);
    }
    // Flared guide shoe with a folded top, twin side ribs and a narrow
    // bearing plate. Keep the nose short of the portico walking limit.
    w.box(iron,x-.097,x+.097,.09,.355,d+.062,d+.129);
    w.box(steel,x-.113,x+.113,.056,.092,d-.014,d+.178);
    // Return the shoe onto a stepped socket, set back from the walk.
    w.box(dark,x-.136,x+.136,.056,.072,d-.012,d+.213);
    sill(w,x-.136,x+.136,d,[
      [.072,.178,steel],[.087,.178,steel],[.087,.198,m.lip],[.072,.213],
    ]);
    for(const side of [-1,1]){
      const u=x+side*.086;
      w.box(steel,u-.011,u+.011,.092,.355,d+.129,d+.154);
    }
    const lip=(side,y,z)=>w.point(x+side*.097,y,d+z);
    w.batch.quad(steel,lip(-1,.355,.154),lip(1,.355,.154),lip(1,.414,.062),lip(-1,.414,.062));
    for(const side of [-1,1])
      w.batch.triangle(iron,lip(side,.355,.154),lip(side,.414,.062),lip(side,.355,.062));
    w.box(iron,x-.075,x+.075,.338,.355,d+.129,d+.154);
    for(const y of [.153,.293])bolt(x,y,d+.129,.023);
    // Seat the existing fasteners on pressed keeper plates inside the
    // channel. A deeper strap ties the two tracks on the removable beam.
    // Profiles are estimated, all behind the toe of the guide shoe.
    for(let y=.65;y<top-.15;y+=.73){
      const strap=x===0;
      const half=strap ? .127 : .049,face=d+(strap ? .132 : .083);
      if(strap)w.box(iron,x-.051,x+.051,y-.053,y+.053,d+.062,d+.112);
      shadeFace(x,y-.012,d+.063,.043,.051,.044,.63);
      w.box(dark,x-half,x+half,y-.051,y+.051,strap ? d+.112 : d+.062,face-.005);
      sill(w,x-half,x+half,face,[
        [y-.051,-.005,iron],[y-.037,.005,steel],[y+.037,.005,m.lip],[y+.051,-.005],
      ]);
      for(const u of [x-half,x+half]){
        w.batch.quad(iron,w.point(u,y-.051,face-.005),w.point(u,y-.037,face+.005),
          w.point(u,y+.037,face+.005),w.point(u,y+.051,face-.005));
      }
      bolt(x,y,face+.005,.019);
      if(strap)for(const side of [-1,1])bolt(x+side*.094,y,face+.005,.013);
    }
    // Keep the shadow tight to the bearing plate at the pavement.
    if(x!==0)footShade(x,d+.213,.136,.065);
  }
  // Carry the contact behind the foot into the recessed side panel.
  // Limit the falloff to the heel plate and the masonry return.
  function guardShade(x,d,setback){
    const side=x<(south[0]+south[1])/2?-1:1;
    const rings=[[.20,.94],[.221,.88],[.247,.49],[.313,.19],[.44,0]];
    const vertex=(i,j)=>{
      const [r,alpha]=rings[j],angle=i*Math.PI/16;
      const z=Math.max(-.459,d+r*Math.sin(angle));
      const u=Math.min(r*Math.cos(angle),setback+Math.max(0,z));
      shade.push(...wing.point(x+side*u,.059,z));
      opacity.push(.014,.019,.027,alpha);
    };
    for(let i=0;i<32;i++)for(let j=1;j<rings.length;j++){
      vertex(i,j-1);vertex(i+1,j-1);vertex(i,j);
      vertex(i+1,j-1);vertex(i+1,j);vertex(i,j);
    }
    // Taper the shade on the vertical panel with the casting. The
    // rounded cap stands farther from the panel than the flared foot.
    const rows=[[.17,.148,.63],[.30,.113,.37],[.45,.121,.28],[.52,.067,.15],[.60,0,0]];
    const back=(i,t)=>{
      const [y,r,alpha]=rows[i];
      shade.push(...wing.point(x+t*(r+.098),y,-.474));
      opacity.push(.014,.019,.027,alpha*(1-t*t));
    };
    for(let i=1;i<rows.length;i++)for(const a of [-1,-.5,0,.5]){
      const b=a+.5;
      back(i-1,a);back(i-1,b);back(i,b);
      back(i-1,a);back(i,b);back(i,a);
    }
  }
  // Contact beneath each plate fades into the wider recess shadow.
  function footShade(x,d,half,edge=.19,strength=1){
    const pad=(u,z,alpha)=>{
      shade.push(...w.point(x+u,.059,d+z));
      opacity.push(.014,.019,.027,alpha*strength);
    };
    const rows=[[-.11,.66],[0,.88],[.025,.58],[.095,.23],[.26,0]];
    for(const side of [-1,1])for(let i=1;i<rows.length;i++){
      const [z,a]=rows[i-1],[end,b]=rows[i];
      for(const [l,r,f] of [[0,half,1],[half,half+edge,0]]){
        pad(side*l,z,a);pad(side*r,z,a*f);pad(side*r,end,b*f);
        pad(side*l,z,a);pad(side*r,end,b*f);pad(side*l,end,b);
      }
    }
  }
  // Keep a flush visual sill behind the public walking limit. Fade the
  // contact shade out over the existing pavement without adding floor hits.
  function threshold(left,right,d,reach,split=false,shadeStart=d){
    const far=split?-2.27:0;
    // Close the millimetre step at the meeting of the two paving batches.
    w.batch.quad(concrete,w.point(left,.051,far),w.point(right,.051,far),
      w.point(right,.057,far),w.point(left,.057,far));
    w.batch.floor(concrete,[[left,d-.12],[right,d-.12],[right,far],[left,far]].map(([x,z])=>{
      const [u,,v]=w.point(x,0,z);return [u,v];
    }),.056);
    const xs=[left,left+.13,left+.55,...(split?[-.46,-.1,0,.1,.46]:[]),right-.55,right-.13,right];
    // Anchor the darkest band to the exposed metal edge in metres.
    // Only the soft outer penumbra scales with the depth of the recess.
    const lip=d===shadeStart ? .164 : .067;
    const rows=[[0,.86],[lip,.74],[lip+.042,.51],[lip+.14,.31],[reach*.62,.12],[reach,0]];
    // Close the strip of pavement between the recessed side panels
    // and the passenger threshold. The centre is hidden by the doors.
    if(shadeStart>d)rows.unshift([d-.07-shadeStart,.86]);
    // Once clear of the two wing jambs, carry the shade sideways onto
    // the walk. Fade to zero beyond each corner instead of clipping it
    // to a straight line down the length of the sidewalk.
    if(!split){
      const i=rows.findIndex(([z])=>z>-shadeStart);
      const [z0,a0]=rows[i-1],[z1,a1]=rows[i];
      rows.splice(i,0,[-shadeStart,a0+(a1-a0)*(-shadeStart-z0)/(z1-z0)]);
    }
    function vertex(i,j,outer=false){
      const x=xs[i],[offset,a]=rows[j],t=Math.max(0,offset/reach);
      const edge=Math.min(x-left,right-x,split?Math.abs(x):Infinity);
      const contact=.68*Math.exp(-edge/.18)*(1-t)**3;
      // Follow the widening arch lining all the way to the wall foot.
      const z=shadeStart+offset;
      const spread=split?Math.max(0,z+2.47)*.25:0;
      const u=x+Math.sign(x)*spread*Math.max(0,1-Math.min(x-left,right-x)/.55);
      const flare=outer?(i===0?-1:1)*z*.82:0;
      shade.push(...w.point(u+flare,.059,z));
      opacity.push(.014,.019,.027,outer?0:a+(1-a)*contact);
    }
    for(let i=1;i<xs.length;i++)for(let j=1;j<rows.length;j++){
      vertex(i-1,j-1);vertex(i,j-1);vertex(i,j);
      vertex(i-1,j-1);vertex(i,j);vertex(i-1,j);
    }
    if(!split)for(let j=1;j<rows.length;j++){
      if(shadeStart+rows[j-1][0]<0)continue;
      for(const i of [0,xs.length-1]){
        vertex(i,j-1);vertex(i,j);vertex(i,j,true);
        if(shadeStart+rows[j-1][0]>0){
          vertex(i,j-1);vertex(i,j,true);vertex(i,j-1,true);
        }
      }
    }
  }

  const d=-2.52,head=4.04;
  w.panel(dark,-5.4,5.4,.055,10.93,d-.04);
  curtain(-5.16,-.075,head,d,48,{right:false});
  curtain(.075,5.16,head,d,48,{left:false});
  for(const x of [-5.16,0,5.16])track(x,d,head);
  // Paired channels share a removable center beam. A wider seating plate
  // and a shallow saddle distinguish its foot from the two jamb guides.
  for(const side of [-1,1]){
    const x=side*.108;
    w.box(dark,x-.023,x+.023,.084,head,d+.025,d+.081);
    w.box(steel,x-.012,x+.012,.355,head,d+.081,d+.101);
    w.box(iron,x-.046,x+.046,.065,.134,d+.042,d+.142);
    bolt(x,.101,d+.142,.019);
  }
  w.box(iron,-.164,.164,3.76,head,d+.113,d+.14);
  for(const y of [3.815,3.965])for(const x of [-.11,.11])bolt(x,y,d+.14,.021);
  // A single bearing socket spans the paired channels. The bevel
  // finishes 24 mm behind the portico limit at depth -2.27.
  w.box(dark,-.216,.216,.056,.077,d+.025,d+.226);
  sill(w,-.216,.216,d,[
    [.077,.226,iron],[.096,.205,steel],[.096,.179,iron],[.077,.167],
  ]);
  for(const sign of [-1,1]){
    const x=sign*.158;
    w.box(steel,x-.036,x+.036,.077,.129,d+.12,d+.158);
    bolt(x,.103,d+.158,.016);
  }
  footShade(0,d+.226,.216,.065);
  threshold(-5.27,5.27,d,3.20,true);
  // Cover the splayed margins of the arch outside the walkable rectangle.
  for(const sign of [-1,1]){
    const edge=(x,z)=>w.point(sign*x,.056,z);
    w.batch.quad(concrete,edge(5.2,-2.27),edge(5.31,-2.27),edge(5.86,.01),edge(5.2,.01));
  }

  // Broad folded fascia with a projecting drip and a recessed lower edge.
  w.box(dark,-5.26,5.26,3.98,5.09,d-.04,d+.095);
  w.box(steel,-5.24,5.24,4.10,5.06,d+.09,d+.15);
  for(let i=-3;i<=3;i++){
    const x=i*1.49;
    w.panel(m.reveal,x-.009,x+.009,4.12,5.04,d+.156);
  }
  for(const y of [4.09,4.27,4.96,5.05])
    w.box(m.reveal,-5.24,5.24,y,y+.048,d+.14,d+.192);

  // Narrow hems return over the sheet and throw a dark line under the drip.
  sill(w,-5.23,5.23,d,[
    [3.975,.095,iron],[4.016,.204,dark],[4.07,.204,steel],[4.091,.182],
  ]);
  sill(w,-5.23,5.23,d,[
    [4.933,.151,iron],[4.96,.214,steel],[5.005,.214,m.lip],[5.04,.174],
  ]);

  const width=5.21,base=5.09,spacing=2*width/14;
  const crown=x=>4.85+5.43*Math.sqrt(Math.max(0,1-(x/5.23)**2));
  // Each wood light has a deep stop behind a narrower painted face.
  // Tessellate the top of the two outer lights to meet the round lining.
  const stop=solid('#737772',.64);
  for(let j=0;j<14;j++){
    const a=-width+j*spacing;
    const pieces=j===0||j===13?6:2;
    for(let k=0;k<pieces;k++){
      const l=a+spacing*k/pieces,r=a+spacing*(k+1)/pieces;
      glass.addPanel(w,[l,r],[base,10.28],{columns:[j+k/pieces,j+(k+1)/pieces],rows:[0,5],
        head:[crown(l),crown(r)],depth:d+.065,filter:[.34,.36,.40]});
    }
    if(j){
      w.box(dark,a-.066,a+.066,base,crown(a),d+.04,d+.095);
      w.box(stop,a-.042,a+.042,base,crown(a),d+.095,d+.156);
    }
  }
  for(let i=1;i<=5;i++){
    const y=base+i*.94,half=5.23*Math.sqrt(1-((y-4.85)/5.43)**2);
    w.box(dark,-half,half,y-.061,y+.061,d+.041,d+.099);
    sill(w,-half,half,d,[
      [y-.054,.099,dark],[y-.034,.164,stop],[y+.031,.164,steel],[y+.054,.098],
    ]);
  }
  // Project the portico shade onto the inset lights. Its sloping lower
  // edge is estimated from the shelter photo. Keep it inside the reveal.
  const arch=(x,t,alpha)=>{
    const low=Math.min(crown(x),Math.max(base,6.94+.42*x));
    shade.push(...w.point(x,low+t*(crown(x)-low),d+.171));
    opacity.push(.007,.012,.024,alpha);
  };
  for(let i=0;i<48;i++){
    const l=width*Math.cos(i*Math.PI/48),r=width*Math.cos((i+1)*Math.PI/48);
    for(const [a,b,lo,hi] of [[0,.055,0,.54],[.055,1,.54,.78]]){
      arch(l,a,lo);arch(r,a,lo);arch(r,b,hi);
      arch(l,a,lo);arch(r,b,hi);arch(l,b,hi);
    }
  }

  // Fade under the projecting cornice and into the inner returns,
  // which stay in shade even when the sidewalk is in direct sun.
  function wash(side,x0,x1,lo,hi,d,alpha){
    const p=(x,y,a)=>{
      shade.push(...wing.point(side*x,y,d));
      opacity.push(.022,.019,.017,a);
    };
    const [a,b,c,e]=alpha;
    p(x0,lo,a);p(x1,lo,b);p(x1,hi,c);
    p(x0,lo,a);p(x1,hi,c);p(x0,hi,e);
  }
  for(const side of [-1,1]){
    wash(side,12.55,half,9.11,9.57,.007,[0,0,.48,.48]);
    wash(side,12.55,half,10.66,10.94,.007,[0,0,.25,.25]);
    wash(side,12.55,13.16,.08,8.68,.148,[.43,0,0,.43]);
    wash(side,12.55,13.16,8.68,11.12,.008,[.34,0,0,.34]);
    for(const [a,b] of [[12.55,29.65],[37.7,half]]){
      wash(side,a,b,.056,.50,.038,[.27,.27,0,0]);
    }
  }

  w=wing;
  const [a,b]=north;
  curtain(a+.08,b-.08,7.34,-.42,90);
  for(const x of [a+.085,b-.085])track(x,-.42,7.36);
  w.box(dark,a,b,7.28,7.65,-.44,-.23);
  w.box(steel,a,b,7.37,7.61,-.23,-.164);
  threshold(a,b,-.42,1.03);
  passengerDoors(w,m,footShade,guardShade,shadeFace,...south);
  threshold(...south,-.39,.83,false,-.23);

  function mesh(name,points,colors,size,material,index=null){
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,size));
    if(index)geo.setIndex(index);
    geo.computeVertexNormals();
    const object=new THREE.Mesh(geo,material);
    object.name=name;
    parent.add(object);
    return geo;
  }
  const galvanized=solid('#a1a9b1',.49);
  galvanized.vertexColors=true;
  // As the slats approach pixel size, fade both the folded normal and
  // the interlock's dark line. Preserve the shadow from the tracks.
  galvanized.onBeforeCompile=shader=>{
    shader.uniforms.gateNormal={value:new THREE.Vector3(-w.tz,0,w.tx)};
    const varying='varying vec2 slat;\n';
    shader.vertexShader=varying+'attribute vec2 fold;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nslat=fold;');
    shader.fragmentShader=varying+'uniform vec3 gateNormal;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        // Estimate the pixel footprint on the flat gate plane. Measuring
        // each tilted fold independently creates bands as the camera moves.
        vec3 face=mat3(viewMatrix)*gateNormal;
        float depth=dot(vViewPosition,face);
        float projectedY=dot(vViewPosition,viewMatrix[1].xyz)/max(abs(depth),.001);
        float footprint=abs(depth)*fwidth(projectedY);
        // Keep the low frequency roll of each slat until its roughly
        // 80 mm pitch approaches two pixels. Drop the sharp seams first.
        float distant=smoothstep(.005,.018,footprint);
        float contrast=1.0-smoothstep(.014,.036,footprint);
        float roll=.87-.14*contrast*cos(6.2831853*slat.x);
        diffuseColor.rgb*=mix(slat.y,roll,distant);
      `)
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        normal=normalize(mix(normal,face,distant));
      `);
  };
  const rolling=mesh('Pier 35 rolling steel',sheet,tints,3,galvanized,indices);
  rolling.setAttribute('fold',new THREE.Float32BufferAttribute(folds,2));
  const contact=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,
    side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  contact.forceSinglePass=true;
  mesh('Pier 35 gate shade',shade,opacity,4,contact);
}
