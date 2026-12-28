import {Vector3,Vector4,TextureLoader,RepeatWrapping,SRGBColorSpace} from 'three';
import {GroundSunMask} from './GroundSunMask.js';
import {passengerEnd,passengerMetal,serviceFace,serviceEnd,loadingGrade} from './CruisePassengerWalk.js';
import {beam} from './WaterfrontFixtures.js';

// Pier 27, using the same station frame as the plaza and passenger drive.
// Esri World Imagery and the 2023 aerial published by SFist show separate
// roofs around an open service court. The dockside photograph in Forever
// Karen's San Francisco cruise port guide shows the loading bays below the
// long strip of glass. Roof breaks, sill heights and spans are estimates.
// The aerial shows a narrower central roof between two recessed plant
// courts, continuing into the north service wing. Stations follow the
// terminal survey. Screen heights and equipment profiles are estimates.
const serviceEave=13.10;
function serviceRoof(frame,box, {panels,membrane,trim,shade,metal,dark}) {
  const left=serviceFace,right=19.1,cap=serviceEave+.35;
  // The central strip drains to either side of a shallow crown.
  // Stop the runs at the two open wells in the rectified aerial.
  const mid=(left+right)/2;
  for(const [a,b] of [[37,40],[54,96],[110,117.8]]){
    box(panels,left,right,a,b,11.89,cap);
    const p=(x,d,y)=>frame.point(x,cap+y,-d);
    for(const x of [left,right]){
      const edge=x+(mid-x)*.035;
      frame.batch.quad(membrane,p(x,a,.035),p(mid,a,.08),p(mid,b,.08),p(x,b,.035));
      frame.batch.quad(shade,p(x,a,0),p(x,b,0),p(x,b,.035),p(x,a,.035));
      const l=Math.min(x,edge),r=Math.max(x,edge);
      box(metal,l,r,a,b,cap+.03,cap+.14);
      box(trim,l-.04,r+.04,a,b,cap+.14,cap+.19);
    }
    for(const d of [a,b])box(trim,left,right,d-.07,d+.07,cap-.13,cap+.15);
  }
  // Two raised white housings face across the service deck. Fit their
  // dark air inlets, splayed shoulders and pitched lids inside each
  // recess, with the intake banks confined to the larger north court.
  for(const [a,b] of [[40,54],[96,110]]){
    const floor=12.43;
    box(shade,left,right,a,b,11.88,floor-.04);
    box(membrane,left,right,a,b,floor-.04,floor);
    for(const x of [left,right]){
      box(panels,x-.08,x+.08,a,b,floor-.02,cap-.2);
      box(trim,x-.12,x+.12,a,b,cap-.2,cap-.09);
    }
    const front=a===40 ? 45 : 105, rear=front+4.45;
    const profile=[[.86,floor],[.86,12.69],[.49,12.83],[.49,13.44],
      [.38,13.48],[.38,13.62],[.61,13.76],[right-mid,13.91]];
    const finishes=[dark,shade,panels,shade,metal,trim,trim];
    for(const side of [-1,1]){
      const ring=d=>profile.map(([x,h])=>frame.point(mid+side*(right-mid-x),h,-d));
      const start=ring(front),end=ring(rear);
      finishes.forEach((m,i)=>frame.batch.quad(m,start[i],end[i],end[i+1],start[i+1]));
      for(const [row,d] of [[start,front],[end,rear]]){
        for(let i=0;i<finishes.length-1;i++)
          frame.batch.quad(i<2?dark:metal,row[i],row[i+1],frame.point(mid,profile[i+1][1],-d),
            frame.point(mid,profile[i][1],-d));
        frame.batch.triangle(metal,row.at(-2),row.at(-1),frame.point(mid,profile.at(-2)[1],-d));
        const x=mid+side*2.07;
        box(dark,x-1.74,x+1.74,d-.025,d+.025,12.82,13.45);
        for(let j=0;j<4;j++){
          const h=12.89+j*.14;
          box(shade,x-1.74,x+1.74,d-.064,d+.064,h,h+.055);
        }
      }
    }
    if(a===96){
      for(const x of [10.32,14.6])for(const d of [97.1,100.62]){
        box(dark,x+.19,x+3.16,d+.17,d+2.94,floor,12.69);
        box(panels,x,x+3.35,d,d+3.11,12.69,13.14);
        box(dark,x+.18,x+3.17,d+.21,d+2.9,13.14,13.20);
        for(let i=1;i<8;i++){
          const station=d+.18+i*.34;
          frame.batch.quad(metal,frame.point(x+.18,13.2,-station),
            frame.point(x+3.17,13.2,-station),frame.point(x+3.17,13.32,-station-.21),
            frame.point(x+.18,13.32,-station-.21));
        }
      }
    }
  }
  // Continue the narrow roof above the end of the pickup canopy.
  const step=117.8,tip=serviceEnd+.1,east=19.78;
  box(shade,left,east,step,tip,cap-.37,cap);
  box(membrane,left,east,step,tip,cap,cap+.08);
  // Fold the west eave out over the upper panels, then turn it into
  // the yard. Share the mitre so the rake continues around the corner.
  const section=[[0,-.94],[.21,-.94],[.21,-.74],[.59,-.48],
    [.69,-.31],[.69,.02],[.75,.02],[.75,.092],[-.14,.133],[-.14,.08]];
  const finishes=[shade,dark,shade,metal,panels,shade,trim,trim,metal];
  const profile=(x,d,sx,sd)=>section.map(([out,h])=>frame.point(x+sx*out,cap+h,-d-sd*out));
  const start=profile(left,step,-1,0),corner=profile(left,tip,-1,1),end=profile(east,tip,0,1);
  finishes.forEach((m,i)=>{
    frame.batch.quad(m,start[i],corner[i],corner[i+1],start[i+1]);
    frame.batch.quad(m,corner[i],end[i],end[i+1],corner[i+1]);
  });
  for(const edge of [start,end]){
    frame.batch.quad(shade,edge[0],edge[1],edge[2],edge[9]);
    for(let i=2;i<5;i++)frame.batch.triangle(panels,edge[9],edge[i],edge[i+1]);
    frame.batch.triangle(trim,edge[9],edge[5],edge[6]);
    frame.batch.quad(trim,edge[9],edge[6],edge[7],edge[8]);
  }
  // Return the projecting head into the recess above the yard.
  box(dark,east-.1,east+.18,step,tip,cap-.53,cap-.25);
  box(shade,east-.08,east+.34,step,tip,cap-.36,cap-.19);
  box(panels,east-.1,east+.32,step,tip+.38,cap-.19,cap+.15);
  box(trim,east-.16,east+.38,step,tip+.44,cap+.15,cap+.23);

  // The raised strip turns west around the plant pad. A line of
  // separate hoods breaks the skyline in the view from the parking
  // court. The pitch and rise above the roof are visual estimates.
  const base=cap+.08;
  // The long upstand in the aerial begins south of the canopy break.
  // Pitch both shoulders into the surrounding membrane, stepping out
  // around the pair of larger housings at the north end.
  const ridge=17.12;
  for(const [l,a,b] of [[15.63,113,135],[13.9,135,144]]){
    box(dark,l,right,a,b,base,base+.14);
    box(panels,l+.08,right-.08,a,b,base+.14,base+.42);
    const point=(x,d,h)=>frame.point(x,base+h,-d);
    for(const x of [l-.07,right+.07]){
      frame.batch.quad(trim,point(x,a,.42),point(x,b,.42),point(ridge,b,.56),point(ridge,a,.56));
      for(const d of [a,b])frame.batch.triangle(metal,point(x,d,.42),point(ridge,d,.42),point(ridge,d,.56));
    }
  }
  for(const d of [136,139.55]){
    box(metal,14.08,16.32,d,d+3,base+.42,base+1.09);
    box(trim,14.03,16.37,d-.05,d+3.05,base+1.09,base+1.18);
    box(dark,14.35,16.05,d+.34,d+2.66,base+1.18,base+1.21);
  }
  // The row just clears the west parapet in the parking court view.
  // Set the hoods between the plant housings and the hall flashing.
  for(let i=0;i<13;i++){
    const d=118.8+2*i;
    const ring=(w,r,h)=>[[-w,-r],[w,-r],[w,r],[-w,r]].map(
      ([x,z])=>frame.point(ridge+x,base+h,-d-z));
    const taper=(mat,a,b)=>{
      for(let j=0;j<4;j++){
        const k=(j+1)%4;
        frame.batch.quad(mat,a[j],a[k],b[k],b[j]);
      }
    };
    taper(metal,ring(.52,.44,.42),ring(.35,.29,1.92));
    const lip=ring(.58,.47,2.06);
    taper(trim,ring(.35,.29,1.92),lip);
    frame.batch.quad(shade,...lip);
    box(dark,ridge-.39,ridge+.39,d-.32,d+.32,base+2.06,base+2.37);
    const skirt=ring(.71,.58,2.37),crown=ring(.39,.28,2.63);
    frame.batch.quad(shade,...skirt);
    taper(trim,skirt,crown);
    frame.batch.quad(metal,...crown);
  }
}

// The aerial shows a low screened mechanical court continuing to the
// northern step of OSM 262476981.
// Keep the open yard between the screen and the boarding gallery.
// Equipment masses and the height of the screen are estimates.
function serviceCourt(box,base,{shade,metal,dark,trim,panels}){
  const left=serviceFace,right=19.68,tip=186.94;
  box(shade,left,right,serviceEnd,tip,base-.04,base+.09);
  const pad=base+.09;
  // Two banks on separate plinths. The shorter bank sits on the
  // berth side with the broad duct turn visible from the water.
  for(const [x,d,w,length,h] of [[10.15,163,3.85,8,2.78],[14.69,163,4.12,8,2.29],
    [10.15,173.48,4.14,6.41,2.12],[15.08,172.4,3.65,5.81,2.58]]){
    const top=pad+h;
    box(dark,x-.06,x+w+.06,d,d+length,pad,pad+.27);
    box(panels,x,x+w,d,d+length,pad+.27,top);
    box(metal,x-.04,x+w+.04,d-.05,d+length+.05,top,top+.14);
    for(const a of [x,x+w]){
      box(shade,a-.04,a+.04,d+.26,d+length-.26,pad+.54,top-.19);
      for(let j=1;j<4;j++){
        const u=d+j*length/4;
        box(metal,a-.07,a+.07,u-.045,u+.045,pad+.54,top-.19);
      }
    }
    for(const t of [.26,.74]){
      const u=d+length*t;
      box(dark,x+.36,x+w-.36,u-length*.19,u+length*.19,top+.14,top+.21);
    }
  }
  box(metal,15.66,18.11,178.2,183.12,pad+.34,pad+1.94);
  box(panels,12.05,18.11,181.42,183.12,pad+.34,pad+1.94);
  // Segment the two long screens on the same pitch. The opening
  // beside the lower court is outside the passenger walk.
  for(const [x,last] of [[left+.09,tip],[right-.09,tip-4.5]]){
    box(dark,x-.08,x+.08,serviceEnd,last,pad,pad+.28);
    box(metal,x-.09,x+.09,serviceEnd,last,pad+1.86,pad+1.96);
    for(let h=.29;h<1.86;h+=.18)box(shade,x-.045,x+.045,serviceEnd,last,pad+h,pad+h+.13);
    const bays=Math.ceil((last-serviceEnd)/3.3);
    for(let i=0;i<=bays;i++){
      const d=serviceEnd+(last-serviceEnd)*i/bays;
      box(metal,x-.08,x+.08,d-.055,d+.055,pad,pad+1.92);
    }
  }
  box(shade,left,right,tip-.15,tip,pad,pad+1.86);
  box(trim,left,right,tip-.18,tip,pad+1.86,pad+1.96);
}

// The north annex wraps the end of the open service court. Keep the
// outside stations of OSM 262476981. Estimate the notch from the light
// roof in the rectified aerial and the two shutters from the ship view.
function quayAnnex(frame,local,box,base,{metal,trim,shade,dark,membrane,cladding,shutter}){
  const batch=frame.batch;
  const west=19.68,leg=22.15,elbow=28.06,east=38.40;
  const start=184,step=186.94,link=193.05,end=197.06;
  const outline=[[west,step],[leg,step],[leg,link],[elbow,link],
    [elbow,start],[east,start],[east,end],[west,end]];
  const roof=membrane.clone();
  roof.color.set('#616768');
  const upper=6.36,head=4.81;
  const wallFace=cladding.clone();
  wallFace.color.set('#c9ced1');
  // Put the door heads under the fixed link. The two clear spans
  // miss its end posts at 184.24 and 192.95 on the berth elevation.
  const portals=[[185.15,191.80],[193.49,196.58]];
  const rail=shutter.clone();
  rail.color.set('#a2acb1');
  rail.emissive.set('#283138');
  function bay(w,a,b){
    w.box(dark,a,b,base,head,-.85,-.74);
    // The registered berth slab continues beneath the shutter.
    for(const x of [a,b]){
      w.box(shade,x-.05,x+.05,base,head,-.76,-.12);
      w.box(trim,x-.093,x+.093,base,head,-.16,.06);
    }
    for(let i=0;i<10;i++){
      const y=.12+i*.46;
      w.box(rail,a+.05,b-.05,y,y+.43,-.74,-.63);
      w.panel(shade,a+.05,b-.05,y+.43,y+.46,-.69);
    }
    w.box(shade,a,b,4.49,head,-.70,.08);
    w.box(metal,a-.15,b+.15,head,head+.14,-.18,.28);
  }

  // A graphite roof behind a thin silver coping. Turn the folded
  // section at every corner, including the two inside corners.
  const section=[[-.03,6.04],[.12,6.12],[.12,6.30],[.21,6.35],[.21,6.45],
    [.05,6.45],[.05,6.92],[.14,6.97],[.14,7.09],[-.26,7.05],[-.26,6.35]];
  const faces=[shade,metal,dark,trim,shade,metal,shade,trim,trim,dark];
  const corners=outline.map(([x,d],i)=>{
    const prev=outline.at(i-1),next=outline[(i+1)%outline.length];
    const nx=Math.sign(next[1]-prev[1]),nd=-Math.sign(next[0]-prev[0]);
    return section.map(([r,h])=>frame.point(x+nx*r,h,-d-nd*r));
  });
  for(let i=0;i<outline.length;i++){
    const j=(i+1)%outline.length;
    const w=local(...outline[i],...outline[j]);
    const pier=(a,b)=>{
      w.box(shade,a,b,base,.48,-.36,-.055);
      w.box(wallFace,a,b,.48,head,-.36,0);
    };
    const berth=outline[i][0]===east && outline[j][0]===east;
    let last=0;
    if(berth){
      for(const [lo,hi] of portals){
        pier(last,lo-start);
        bay(w,lo-start,hi-start);
        last=hi-start;
      }
    }
    pier(last,w.length);
    w.box(wallFace,0,w.length,head,upper,-.36,0);
    // Break the long blank walls into folded panels with a recessed
    // upper course. Keep the ribbing continuous through the corners.
    const count=Math.ceil(w.length/4.7);
    for(let k=0;k<count;k++){
      const a=k*w.length/count,b=(k+1)*w.length/count;
      if(!berth){
        w.box(wallFace,a+.08,b-.08,.51,4.42,0,.10);
        w.box(shade,a+.08,b-.08,4.42,4.49,0,.105);
      }
      w.box(metal,a,a+.075,.48,6.12,-.05,.14);
    }
    faces.forEach((mat,k)=>batch.quad(mat,corners[i][k],corners[j][k],
      corners[j][k+1],corners[i][k+1]));
  }
  // Drain each leg toward its centre. The connecting strip shares
  // the same high edges at the two wall lines, with no roof over
  // the open pocket facing the service court.
  for(const [l,r,from] of [[west,leg,step],[leg,elbow,link],[elbow,east,start]]){
    box(shade,l,r,from,end,upper-.12,upper);
    const valley=(l+r)/2;
    const point=(x,d)=>frame.point(x,x===valley?6.49:6.71,-d);
    for(const x of [l,r]){
      batch.quad(roof,point(x,from),point(x,end),point(valley,end),point(valley,from));
    }
  }
}

export function buildTerminalQuay(batch,frame,local,solid,materials,quayWindows){
  const {metal,shade,dark,trim,sidingMetal,plaza,membrane}=materials;
  const apron=.045, end=132, top=13.96;
  const box=(m,x1,x2,d1,d2,y1,y2)=>frame.box(m,x1,x2,y1,y2,-d2,-d1);
  const glass=plaza.apply(solid('#477580',.28),{strength:.42,blur:.29});
  const light=plaza.apply(solid('#93b6bd',.30),{strength:.38,blur:.3});
  glass.emissive.set('#253d45');
  const shutter=solid('#788185');
  const panels=sidingMetal.clone();
  panels.color.set('#cdd2d1');
  panels.emissive.set('#414854');

  function ribbon(w,sill,head,pitch,pane){
    const n=Math.ceil(w.length/pitch);
    w.panel(pane,0,w.length,sill,head,.012);
    for(let i=0;i<=n;i++){
      const x=w.length*i/n;
      w.box(metal,x-.032,x+.032,sill,head,.01,.105);
    }
    for(const y of [sill,(sill+head)/2,head])w.box(shade,0,w.length,y-.038,y+.038,0,.105);
  }
  // In the dock photograph the full-height corner changes to a long
  // inset ribbon above the doors. The fixed gallery masks the lower
  // panes further north. The sill depth and girder spacing are estimates.
  const liner=solid('#1b3040');
  // The berth photo shows silver siding nearly to the head of the
  // transfer stair. The darker window band sits behind a folded sill.
  const spandrel=passengerMetal(solid,5.91,8.25,true);
  spandrel.emissiveMap=spandrel.map;
  spandrel.emissive.set('#87909a');
  const eaves={berth:[],north:[],end};
  function hallReturn(w,side){
    const length=w.length, inset=.56;
    const recess=side ? local(39-inset,21.5,39-inset,end-inset)
                      : local(39-inset,end-inset,19.1,end-inset);
    // Wrap the glass around the north corner under a common soffit.
    quayWindows(recess,true);
    w.box(shade,0,length,13.68,top,-2.24,0);
    w.box(dark,0,length,13.42,13.68,-1.65,-.48);
    w.box(metal,0,length,13.39,13.44,-.61,-.36);
    // Fold the deep fascia back to the glazing shoe. Cut the shared
    // corner on the bisector so the reveal keeps its depth on the turn.
    const profile=[[5.91,-.36],[5.91,.04],[6.14,.12],[7.94,.12],
      [8.07,.06],[8.15,.06],[8.22,-.47],[8.25,-.47],[8.25,-1.14]];
    const finishes=[dark,metal,spandrel,trim,metal,shade,trim,dark];
    const point=(last,[y,d])=>{
      const u=last ? length+(side?d:0) : (side?0:-d);
      return w.point(u,y,d);
    };
    for(let i=0;i<finishes.length;i++){
      const a=profile[i],b=profile[i+1];
      batch.quad(finishes[i],point(false,a),point(true,a),point(true,b),point(false,b));
    }
    if(side){
      // Close the step behind the last full-height fin at the plaza.
      w.box(dark,0,.12,5.91,13.76,-1.91,.11);
      w.box(trim,0,.075,6.43,13.68,-.11,.04);
    }
    const count=Math.ceil(recess.length/1.71);
    recess.panel(liner,0,recess.length,8.25,13.68,-1.56);
    for(let i=0;i<=count;i++){
      const u=i*recess.length/count;
      if(i>0 && i<count && i%3===0){
        const station=side?u:u+inset;
        w.panel(shade,station-.023,station+.023,6.14,7.94,.125);
      }
      if(i%3===0){
        recess.box(shade,u-.083,u+.083,8.25,13.58,-1.56,-.13);
        recess.box(metal,u-.095,u+.095,8.25,13.58,-.14,-.09);
        // Carry the bearing through the recess. The outer tapers
        // start at the wall line, on these same mullion centres.
        if(!side || i>0){
          recess.box(dark,u-.067,u+.067,13.32,13.68,.045,inset+.14);
          recess.box(shade,u-.116,u+.116,13.28,13.33,.045,inset+.14);
          if(side)eaves.berth.push(21.5+u);
          else eaves.north.push(inset+u);
        }
      }else{
        recess.box(shade,u-.035,u+.035,8.25,13.58,-.46,-.09);
      }
    }
    if(!side)w.box(panels,length-.10,length,6.43,13.86,-2.15,0);
  }

  // Four shutters precede the transfer stair in the berth photograph.
  // Keep the first opening on the lower quay behind the public fence.
  // The two sides of the stair have different estimated bay spacing.
  const cladding=passengerMetal(solid,apron,6.43,true);
  cladding.emissive.set('#838a94');
  cladding.emissiveMap=cladding.map;
  // The hard shadow underneath the boarding gallery and the softer
  // light from the apron continue outside the player shadow range.
  const dockWall=cladding.clone();
  dockWall.onBeforeCompile=shader=>{
    shader.uniforms.dockFrame={value:new Vector4(...frame.origin,frame.tx,frame.tz)};
    shader.vertexShader='uniform vec4 dockFrame; varying vec2 dockPoint;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`
        #include <begin_vertex>
        dockPoint=vec2(dot(position.xz-dockFrame.xy,vec2(dockFrame.w,-dockFrame.z)),position.y);
      `);
    shader.fragmentShader='varying vec2 dockPoint;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        float depth=5.8-dockPoint.y;
        float gallery=smoothstep(71.1,71.45,dockPoint.x-.31*depth);
        float edge=smoothstep(0.,.56,depth);
        float light=mix(.46+.54*edge,.21+.56*smoothstep(0.,5.3,depth),gallery);
        outgoingLight*=mix(vec3(.08,.15,.21),vec3(1.),light);
        #include <opaque_fragment>
      `);
  };
  const sectional=plaza.apply(solid('#48585e',.43),{strength:.18,blur:.48});
  // The berth photo ends the shutter run with a broader, much darker
  // glazed opening beneath the transfer landing. Its width is estimated.
  const transfer=122;
  function freightWall(w,centers,width,face){
    // Continuous folded sill around both elevations. The plaza corner
    // remains open behind the fins up to the first structural bay.
    const head=5.79, skin=face==='north' ? cladding : dockWall;
    w.box(skin,0,w.length,5.06,head,-.36,0);
    w.box(dark,0,w.length,head,5.91,-.36,.21);
    if(face==='corner'){
      w.box(shade,0,w.length,5.91,6.43,-.36,.18);
      w.box(metal,0,w.length,6.31,6.40,.17,.26);
    }else hallReturn(w,face==='berth');
    for(const [i,center] of centers.entries()){
      const start=i ? (centers[i-1]+center)/2 : 0;
      const end=i+1<centers.length ? (center+centers[i+1])/2 : w.length;
      const gate=face==='berth' && i===centers.length-1;
      const span=gate ? 6.2 : width;
      const a=center-span/2,b=center+span/2;
      for(const [l,r] of [[start,a],[b,end]]){
        w.box(skin,l,r,.53,5.06,-.36,0);
        w.box(shade,l,r,apron,.53,-.36,-.035);
      }
      w.box(metal,start,start+.095,.52,head,-.05,.09);
      // The shutter grid sits back from the ribbed loading wall.
      // Full-depth reveals close both sides of each structural opening.
      w.box(dark,a,b,apron,4.71,-.96,-.88);
      for(const x of [a,b])w.box(shade,x-.055,x+.055,apron,4.71,-.90,-.34);
      w.box(shade,a,b,4.62,4.71,-.93,-.31);
      w.box(metal,a,b,4.71,5.06,-.42,.09);
      for(const x of [a,b])w.box(trim,x-.065,x+.065,apron,4.71,-.44,.065);
      if(gate){
        w.panel(liner,a,b,apron,4.62,-.82);
        w.box(shade,a,b,3.55,3.67,-.86,-.61);
        for(let j=0;j<=4;j++){
          const x=a+span*j/4;
          w.box(metal,x-.048,x+.048,apron,4.62,-.86,-.62);
        }
        continue;
      }
      for(let j=0;j<6;j++){
        const y=apron+j*.77;
        w.panel(j===0 ? shutter : sectional,a,b,y,y+.68,-.78);
        w.box(metal,a,b,y+.68,y+.77,-.79,-.72);
      }
      for(let j=1;j<4;j++){
        const x=a+width*j/4;
        w.box(metal,x-.036,x+.036,apron,4.67,-.78,-.69);
      }
      if(end-b>2.6){
        w.box(shutter,b+.76,b+2.18,apron,2.48,-.03,.09);
        w.panel(dark,b+.86,b+2.08,1.53,2.29,.16);
        w.box(shade,b+.55,b+2.4,head-1.04,head-.57,-.05,.06);
      }
    }
    w.box(metal,0,w.length,5.11,5.16,-.03,.065);
  }
  freightWall(local(39,3.4,39,21.5),[8.5],4.25,'corner');
  freightWall(local(39,21.5,39,end),[27.025,42,56.8,78,93.5,109,transfer].map(d=>d-21.5),4.25,'berth');
  freightWall(local(39,end,19.1,end),[4.975,14.925],5.85,'north');
  box(panels,19.1,19.32,70.5,end,11.66,top+.06);

  const strut=(m,a,b,width)=>beam(batch,m,frame.point(a[0],a[2],-a[1]),frame.point(b[0],b[2],-b[1]),width);
  // The fixed gallery begins with a cantilevered run along the hall.
  // Beyond the corner its roof opens into a steel lattice over the court.
  // OSM 262476981 steps out to the gallery at d=71.23. Keep the
  // low roof independent of the main eave with a continuous shadow gap.
  const floor=6.20,cap=9.90,start=71.23,foot=start-9;
  const stepRun=.275,low=transfer+3.51,high=low+18*stepRun,landing=(apron+floor)/2;
  box(shade,38.4,41.48,start,low,floor-.40,floor);
  box(shade,38.4,40.23,low,high,floor-.40,floor);
  box(shade,40.23,41.48,low,high-2,floor-.40,floor);
  box(shade,38.4,41.48,high,192.95,floor-.40,floor);
  box(panels,38.4,41.48,end,192.95,floor,floor+.88);
  // Recess the dark stair landing into the end of the cantilever.
  box(panels,39,39.25,start,start+.16,floor,cap);
  box(panels,41.26,41.48,start,start+.16,floor,cap);
  box(panels,39.25,41.26,start,start+.16,8.66,cap);
  box(shade,39.25,41.26,start+1.1,start+1.2,floor,8.66);
  box(glass,39.32,41.19,start+1.04,start+1.10,6.5,8.55);
  // The fixed link returns in glass above the low service roof.
  const returnEnd=local(41.48,192.95,38.4,192.95);
  returnEnd.box(panels,0,returnEnd.length,floor,7.08,-.24,0);
  ribbon(returnEnd,7.08,cap-.16,1.56,glass);
  returnEnd.box(shade,0,returnEnd.length,cap-.16,cap+.12,-.26,.08);
  const gallery=local(41.48,start,41.48,end);
  // The ship-side view shows two deep runs of glazing in a pale
  // folded case. Open the first run into the shadow of the stair
  // landing. Keep the joints and returns on one structural module.
  const skin=panels.clone();
  skin.color.set('#f1f5f6');
  skin.emissive.set('#828c98');
  function galleryFront(){
    const bay=gallery.length/38,sill=floor+1.42,head=cap-.28;
    gallery.box(skin,0,gallery.length,floor,sill-.09,-.32,0);
    gallery.box(trim,0,gallery.length,sill-.09,sill,-.35,.09);
    gallery.box(skin,0,gallery.length,head,cap,-.42,.04);
    gallery.box(dark,0,gallery.length,head-.14,head,-.67,.05);
    const tinted=plaza.apply(solid('#253e50',.23),{strength:.23,blur:.19});
    tinted.emissive.set('#18212e');
    for(const [first,last] of [[0,8],[16,33]]){
      const l=first*bay,r=last*bay;
      gallery.panel(liner,l,r,sill,head,-1.38);
      for(const x of [l,r])gallery.box(shade,x-.05,x+.05,sill,head,-1.4,.015);
      const inset=first===0 ? .58 : .32;
      gallery.panel(tinted,l,r,sill,head-.14,-inset);
      gallery.box(shade,l,r,(sill+head)/2-.05,(sill+head)/2+.03,-inset,-inset+.09);
      for(let i=first+1;i<last;i++){
        const u=i*bay;
        gallery.box(i%4 ? metal : shade,u-.047,u+.047,sill,head,-inset-.02,i%4 ? .10-inset : .035);
      }
    }
    for(const [first,last] of [[8,16],[33,38]])
      gallery.box(skin,first*bay,last*bay,sill,head,-.34,0);
    for(let i=1;i<38;i++){
      const u=i*bay;
      const solidBay=(i>=8 && i<=16) || i>=33;
      gallery.panel(metal,u-.032,u+.032,floor,solidBay ? head : sill-.09,.018);
    }
  }
  galleryFront();
  // The gallery has its own shallow shed roof. Carry the high edge
  // into the recessed glass and return the projecting nose around
  // both ends, clear of the open lattice over the loading court.
  const hood=[[38.40,cap+.39],[41.98,cap+.09],
    [41.98,cap-.08],[41.89,cap-.16],[41.48,cap-.16],[41.48,cap],[38.40,cap]];
  const layers=[membrane,trim,metal,dark,shade,shade,metal];
  const roofPoint=([x,h],d)=>frame.point(x,h,-d);
  const hoodStart=start-.34;
  for(let i=0;i<hood.length;i++){
    const a=hood[i],b=hood[(i+1)%hood.length];
    batch.quad(layers[i],roofPoint(a,hoodStart),roofPoint(a,end),roofPoint(b,end),roofPoint(b,hoodStart));
  }
  for(const d of [hoodStart,end]){
    const face=hood.map(q=>roofPoint(q,d));
    batch.quad(metal,face[0],face[1],face[5],face[6]);
    batch.triangle(metal,face[1],face[2],face[5]);
    batch.quad(shade,face[2],face[3],face[4],face[5]);
  }
  box(shade,38.40,38.96,start,end,cap-.2,cap);
  box(shade,41.16,41.48,end-.15,end,7.08,cap);
  box(shade,39.0,41.16,start,end,cap-.20,cap-.14);
  box(dark,41.46,41.89,start-.18,end,cap-.33,cap-.16);
  box(skin,41.46,41.64,start,end,floor-.32,floor-.02);
  // Line the supports up with solid piers, never across a door.
  for(const d of [start,73.5,84,89,99.5,104,115,117.9,131.45]){
    box(metal,39,41.56,d-.13,d+.13,floor-.62,floor-.39);
    strut(shade,[39,d,4.88],[41.32,d,5.67],.16);
  }
  // The screened transfer stair meets the floor of the fixed gallery.
  const steps=36,run=(start-foot)/steps;
  for(let i=0;i<steps;i++){
    const d=foot+run*i,h=apron+(floor-apron)*(i+1)/steps;
    box(metal,39.25,41.26,d,d+run,h-.21,h);
  }
  for(const x of [39.25,41.26]){
    const p=(d,y)=>frame.point(x,y,-d);
    batch.quad(panels,p(foot,apron),p(start,5.82),p(start,7.05),p(foot,.895));
    strut(trim,[x,foot,.895],[x,start,7.05],.10);
    strut(metal,[x,foot,1.28],[x,start,7.435],.074);
    for(let i=0;i<=9;i++){
      const d=foot+run*i*4,h=apron+(floor-apron)*i/9;
      box(metal,x-.035,x+.035,d-.035,d+.035,h+.83,h+1.24);
    }
  }
  batch.quad(shade,frame.point(39.25,apron,-foot),frame.point(41.26,apron,-foot),
    frame.point(41.26,5.82,-start),frame.point(39.25,5.82,-start));
  // A return stair descends beside the dark opening at the
  // hall corner. Fit both flights inside the gallery projection, well
  // behind the wheel track. The half landing and rise are estimates.
  box(shade,39.06,41.45,low-1.28,low,landing-.24,landing);
  for(const x of [39.16,41.34])box(metal,x-.07,x+.07,low-1.21,low-1.07,apron,landing);
  for(const [x0,x1,from,to] of [[39.06,40.21,apron,landing],[40.29,41.44,floor,landing]]){
    const h=t=>from+(to-from)*t;
    for(let i=0;i<18;i++){
      const y=h((i+(to>from?1:0))/18);
      box(metal,x0,x1,high-(i+1)*stepRun,high-i*stepRun,y-.18,y);
    }
    for(const x of [x0,x1]){
      for(const y of [-.12,.99])strut(trim,[x,high,from+y],[x,low,to+y],y<0 ? .21 : .075);
      for(let i=0;i<=4;i++){
        const d=high-(high-low)*i/4,y=h(i/4);
        box(metal,x-.035,x+.035,d-.035,d+.035,y-.06,y+1);
      }
    }
  }
  // Brace the open frame over the fixed gallery at its support lines.
  for(let i=0;i<=7;i++){
    const d=end+(192.95-end)*i/7;
    for(const x of [38.54,41.34]){
      if(i<7)strut(metal,[x,d,4.06],[x,d+1.45,5.84],.16);
      box(trim,x-.115,x+.115,d-.105,d+.105,7.06,cap);
    }
  }
  ribbon(local(41.48,end,41.48,192.95),7.08,cap-.16,1.85,light);
  ribbon(local(38.4,184,38.4,end),7.08,cap-.16,1.85,glass);
  for(const x of [38.52,41.36]){
    box(metal,x-.12,x+.12,end,192.95,cap-.17,cap+.12);
    for(let i=0;i<=7;i++){
      const d=end+(192.95-end)*i/7;
      box(shade,x-.14,x+.14,d-.16,d+.16,apron,floor-.37);
    }
  }
  for(let i=0;i<=28;i++){
    const d=end+i*(192.95-end)/28;
    box(trim,38.4,41.48,d-.065,d+.065,cap-.03,cap+.13);
  }

  // Dock photograph and SFist aerial: a separate glazed ship bridge
  // carried by three portal frames on the apron, not on the hall roof.
  // Its parked position, spans and headroom are estimates. Keep the
  // service lane under it and the quay edge at x > 54 clear.
  // The lift towers straddle a narrower glazed passage. The dock photo
  // shows the machinery above the tube through an open trussed head,
  // with a single pair of legs at the outer end. Clearances estimated.
  const bridge=plaza.apply(solid('#477e89',.27),{strength:.42,blur:.34,backOpacity:.35});
  bridge.transparent=true;
  bridge.opacity=.78;
  bridge.depthWrite=false;
  bridge.forceSinglePass=true;
  bridge.emissive.set('#396575');
  const near=130,far=178,mid=(near+far)/2;
  const steel=solid('#bfccd6',.46);
  steel.emissive.set('#475868');
  const bridgeFloor=4.86, bridgeHead=8.06;
  box(shade,44,48,near,far,4.52,bridgeFloor);
  // Two overlapping sleeves step in at the centre lift. The folded
  // roof and raised side beams are visible through the open trusses.
  const sleeves=[[near,mid,.04,8.46],[mid,far,.18,8.28]];
  for(const [a,b,inset,top] of sleeves){
    const l=44+inset,r=48-inset;
    box(shade,l,r,a,b,bridgeHead,top-.065);
    box(trim,l-.06,r+.06,a,b,top-.065,top);
    for(let d=a+.75;d<b;d+=1.5)box(metal,l,r,d-.04,d+.04,top,top+.065);
    for(const x of [l,r]){
      box(steel,x-.09,x+.09,a,b,top-.13,top+.13);
      box(dark,x-.09,x+.09,a,b,4.35,4.55);
    }
  }
  // Behind the glass the floor beams, handrail and internal web remain
  // visible. Offset the sections where the gangway telescopes.
  for(const side of [-1,1]){
    const x=46+side*2;
    for(const [a,b,inset] of sleeves){
      const u=x-side*inset;
      local(u,a,u,b).panel(bridge,0,b-a,bridgeFloor,bridgeHead);
      for(const h of [bridgeFloor,bridgeHead])
        box(steel,u-.10,u+.10,a,b,h-.13,h+.085);
      box(metal,u-.04,u+.04,a,b,5.82,5.89);
      for(let i=0;i<=16;i++){
        const d=a+i*1.5;
        box(i%4 ? metal : steel,u-.047,u+.047,d-.04,d+.04,bridgeFloor,bridgeHead);
        if(i%4===0 && i<16){
          const v=u-side*.14;
          strut(trim,[v,d,bridgeFloor],[v,d+3,bridgeHead],.105);
          strut(trim,[v,d+3,bridgeHead],[v,d+6,bridgeFloor],.105);
        }
      }
    }
    box(steel,x-.07,x+.07,near,far,10.86,11.01);
    box(trim,x-.08,x+.08,near,far,8.43,8.55);
    for(let d=near;d<=far;d+=6){
      box(steel,x-.075,x+.075,d-.07,d+.07,8.30,10.92);
      if(d<far)strut(metal,[x,d,10.94],[x,d+1.55,8.36],.11);
    }
  }
  for(let d=near;d<=far;d+=3){
    box(trim,43.95,48.05,d-.063,d+.063,8.54,8.63);
    if((d-near)%6===0){
      box(steel,43.94,48.06,d-.074,d+.074,10.86,11.01);
      if(d<far)strut(metal,[44,d,10.93],[48,d+6,10.93],.11);
    }
  }
  // Deep accordion surrounds at the docking ends. The central panels
  // are set back inside the passage instead of capping it with glass.
  for(const [d,s] of [[near,1],[far,-1]]){
    const face=local(44,d,48,d);
    face.box(dark,0,4,bridgeFloor,bridgeHead,-.96*s-.035,-.96*s+.035);
    face.panel(glass,.48,3.52,5.08,7.84,-.92*s);
    face.box(steel,1.95,2.05,5.02,7.91,-.92*s-.06,-.92*s+.06);
    for(let i=0;i<6;i++){
      const z=d+s*(.07+i*.15),m=i===0 ? steel : shade;
      for(const x of [44.18,47.82])box(m,x-.24,x+.24,z-.056,z+.056,4.84,8.12);
      box(m,44.42,47.58,z-.056,z+.056,7.77,8.12);
    }
  }
  for(const d of [near,mid,far]){
    const span=d===far ? 0 : 1.34;
    const legs=span ? [d-span,d+span] : [d];
    for(const z of legs){
      // Three triangular cells form the open crown above each lift.
      for(const h of [12.75,14.46])box(steel,43.08,48.92,z-.11,z+.11,h,h+.19);
      for(let i=0;i<6;i++){
        const a=43.24+i*.92;
        strut(steel,[a,z,i%2 ? 14.53 : 12.83],[a+.92,z,i%2 ? 12.83 : 14.53],.13);
      }
      box(steel,43.1,48.9,z-.15,z+.15,4.19,4.54);
      for(const x of [43.24,48.76]){
        box(steel,x-.16,x+.16,z-.16,z+.16,.52,14.59);
        const guide=x+(x<46 ? .22 : -.22);
        box(shade,guide-.048,guide+.048,z-.08,z+.08,4.53,12.76);
        box(metal,x-.26,x+.26,z-.25,z+.25,10.8,11.73);
        strut(steel,[x,z,11.56],[x<46?44.32:47.68,z,12.8],.15);
        // Low rolling carriages sit on the two flat shoulders of the lane.
        box(steel,x-.34,x+.34,z-.71,z+.71,.42,.69);
        for(const offset of [-.43,.43]){
          const p=(angle,dx)=>frame.point(x+dx,apron+.22+.22*Math.cos(angle),-z-offset+.22*Math.sin(angle));
          for(let i=0;i<10;i++){
            const a=i*Math.PI/5,b=(i+1)*Math.PI/5;
            batch.quad(dark,p(a,-.21),p(b,-.21),p(b,.21),p(a,.21));
            for(const dx of [-.21,.21])batch.triangle(shade,p(a,dx),p(b,dx),frame.point(x+dx,apron+.22,-z-offset));
          }
        }
      }
    }
    if(span)for(const x of [43.24,48.76]){
      for(const h of [.53,4.19,12.75,14.46])box(steel,x-.15,x+.15,d-span,d+span,h,h+.19);
      strut(trim,[x,d-span,12.84],[x,d+span,14.54],.15);
    }
    if(d>near){
      // Carry the change in level between the fixed and rolling
      // galleries in a sloped, enclosed transfer bay. Leave the lift
      // guides outside the glass, including the single north portal.
      const center=d===far ? d-1.68 : d;
      const point=(t,z,y)=>frame.point(41.48+2.72*t,floor+(bridgeFloor-floor)*t+y,-center-z);
      for(const [y,mat] of [[-.22,shade],[2.63,steel]]){
        batch.quad(mat,point(0,-1,y),point(0,1,y),point(1,1,y),point(1,-1,y));
      }
      for(const z of [-1,1]){
        for(const [lo,hi,mat] of [[-.22,.71,skin],[.71,2.38,glass],[2.38,2.63,steel]])
          batch.quad(mat,point(0,z,lo),point(1,z,lo),point(1,z,hi),point(0,z,hi));
        for(const t of [0,.5,1])beam(batch,metal,point(t,z,.68),point(t,z,2.41),.085);
      }
    }
  }

  serviceRoof(frame,box,{panels,membrane,trim,shade,metal,dark});
  // Fit the deep openings to the existing five service stations. The
  // pickup view shows a broad, cool band of ribbed aluminum above a
  // darker loading level. Door widths and panel breaks are estimated.
  const courses=passengerMetal(solid,1.06,serviceEave,true);
  courses.color.set('#bfceda');
  // Light falls off below the projecting loading head. Across the
  // corner the upper hall shades the first bays facing the ship.
  courses.onBeforeCompile=shader=>{
    shader.uniforms.loadingFace={value:serviceFace};
    shader.uniforms.yardAxes={value:new Vector4(...frame.origin,frame.tx,frame.tz)};
    shader.vertexShader='uniform vec4 yardAxes; varying vec3 yardPos;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`
        #include <begin_vertex>
        vec2 delta=position.xz-yardAxes.xy;
        yardPos=vec3(dot(delta,yardAxes.zw),dot(delta,vec2(yardAxes.w,-yardAxes.z)),position.y);
      `);
    shader.fragmentShader='uniform float loadingFace; varying vec3 yardPos;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        float h=yardPos.z;
        float underHead=smoothstep(4.42,5.2,h)*(1.-step(5.42,h))
                       *(1.-smoothstep(loadingFace,loadingFace+.35,yardPos.x));
        float corner=smoothstep(19.5,19.8,yardPos.x)*(1.-smoothstep(132.,141.-h*.55,yardPos.y));
        float rim=smoothstep(11.68,12.86,h);
        float belt=smoothstep(9.28,9.74,h)*(1.-step(9.74,h))
                  *(1.-smoothstep(loadingFace,loadingFace+.18,yardPos.x));
        outgoingLight*=mix(vec3(1.),vec3(.36,.46,.59),max(max(underHead,.61*belt),max(corner,.91*rim)));
        #include <opaque_fragment>
      `);
  };
  const reveal=passengerMetal(solid,loadingGrade,5.5,true);
  reveal.color.set('#acbbc5');
  // The deeper head cuts a band of shadow across the corrugations.
  // Measure the shade in the same local metres as the jambs.
  reveal.onBeforeCompile=shader=>{
    shader.uniforms.loadingWall={value:new Vector4(...west.origin,west.tx,west.tz)};
    shader.vertexShader='uniform vec4 loadingWall; varying vec2 bayUV;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`
        #include <begin_vertex>
        bayUV=vec2(dot(position.xz-loadingWall.xy,loadingWall.zw),position.y);
      `);
    shader.fragmentShader='varying vec2 bayUV;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        float u=mod(bayUV.x,8.)-4.;
        float side=smoothstep(1.45,2.28,abs(u));
        float hood=smoothstep(3.71,5.15,bayUV.y);
        float foot=1.-smoothstep(1.10,1.66,bayUV.y);
        outgoingLight*=(1.-.42*side)*(1.-.63*hood-.28*foot);
        #include <opaque_fragment>`);
  };
  const west=local(serviceFace,serviceEnd,serviceFace,117.62);
  const lintel=5.42,depth=1.48,back=serviceFace+depth;
  box(courses,back,19.68,passengerEnd,serviceEnd-.58,apron,serviceEave);
  // Behind the open lattice the metal wall turns into the yard.
  // Return the courses under the existing roof lip, keeping the yard
  // open. Continue the pickup wall's estimated eight-metre bay rhythm.
  const east=local(19.68,end,19.68,serviceEnd-.58);
  east.box(shade,0,east.length,apron,1.43,0,.06);
  east.box(dark,0,east.length,1.43,serviceEave,0,.03);
  for(let a=0;a<east.length;a+=8){
    const b=Math.min(east.length,a+8);
    for(const [lo,hi] of [[1.48,5.42],[5.56,8.32],[8.44,11.41],[11.53,serviceEave-.14]])
      east.box(courses,a+.06,b-.06,lo,hi,.03,.145);
  }
  box(sidingMetal,6.9,back,117.45,117.62,apron,11.87);
  box(courses,serviceFace,back,passengerEnd,117.8,11.87,serviceEave);
  // Wrap punched glazing onto the north face, with shaded reveals
  // and a sill returning all the way to the glass.
  const slot=plaza.apply(solid('#1e394b',.22),{strength:.55,blur:.17});
  function lights(w,a,b,sill,head,thickness){
    const recess=.49;
    w.box(dark,a,b,sill,head,-thickness,-recess);
    w.panel(slot,a+.09,b-.09,sill+.08,head-.08,.025-recess);
    for(const u of [a,b])w.box(shade,u-.065,u+.065,sill,head,-recess,.055);
    const panes=Math.round((b-a)/1.55);
    for(let i=1;i<panes;i++){
      const u=a+(b-a)*i/panes;
      w.box(metal,u-.04,u+.04,sill,head,-recess,-.29);
    }
    w.box(trim,a-.08,b+.08,sill-.08,sill,-recess,.13);
    w.box(shade,a,b,head-.09,head,-recess,.12);
  }
  // Break the long face at the structural grid. Recess the window
  // course between two banks of folded siding. Keep the middle bay
  // solid as in the view across the parking court.
  const sill=8.51,head=9.74;
  west.panel(dark,.58,west.length,lintel,serviceEave,-.59);
  for(let u=0;u<west.length;u+=8){
    const l=Math.max(.58,u+.09),r=Math.min(u+7.91,west.length);
    west.box(courses,l,r,lintel,8.32,-.57,.12);
    west.box(courses,l,r,head,serviceEave,-.57,.12);
    west.box(shade,l,r,8.32,sill,-.57,.04);
    if(u===16||r-l<6.16){
      west.box(courses,l,r,sill,head,-.57,0);
    }else{
      west.box(panels,l,u+1.84,sill,head,-.57,-.22);
      lights(west,u+1.84,u+6.16,sill,head,depth);
      west.box(panels,u+6.16,r,sill,head,-.57,-.22);
    }
    west.box(shade,l,r,head,head+.14,-.14,.22);
    west.box(trim,l,r,head+.14,head+.21,.12,.25);
    if(u>0)west.box(metal,u-.066,u+.066,lintel,serviceEave,-.56,-.075);
  }
  // The long silver belt folds out above the service openings. Turn
  // its sloping soffit and rain cap around the end without a square
  // overlap. The section is estimated from the pickup and berth photos.
  function wrap(section,finishes){
    const row=(x,d,dx,dd)=>section.map(([out,h])=>frame.point(x+dx*out,h,-d-dd*out));
    const start=row(serviceFace,117.62,-1,0);
    const corner=row(serviceFace,serviceEnd,-1,1);
    const end=row(19.68,serviceEnd,0,1);
    finishes.forEach((m,i)=>{
      batch.quad(m,start[i],corner[i],corner[i+1],start[i+1]);
      batch.quad(m,corner[i],end[i],end[i+1],corner[i+1]);
    });
    for(const edge of [start,end]){
      for(let i=1;i<section.length-1;i++)batch.triangle(shade,edge[0],edge[i],edge[i+1]);
    }
  }
  west.box(dark,0,west.length,lintel-.23,lintel,-depth,0);
  wrap([[0,5.19],[.32,5.19],[.88,5.37],[.88,5.52],[.81,5.52],[.81,5.94],
    [.86,5.97],[.86,6.05],[.12,6.17],[0,6.17]],
    [dark,shade,metal,dark,panels,metal,trim,metal,shade]);
  wrap([[0,8.26],[.23,8.26],[.34,8.36],[.34,8.42],[0,8.48]],
    [dark,metal,trim,metal]);
  // Splay each solid pier into the throat. Keep the concrete kick
  // below the folded siding, with both meeting the same jamb line.
  function jamb(a,b){
    const left=a>.58 ? .31 : 0,right=b<west.length ? .31 : 0;
    for(const [lo,hi,m,out] of [[apron,1.41,shade,.08],[1.41,1.52,metal,.19],
      [1.52,lintel-.23,courses,.14]]){
      const l=a+left,r=b-right;
      west.box(m,l,r,lo,hi,-depth,out);
      if(left)west.box(shade,a,l,lo,hi,-depth,-.27);
      if(right)west.box(shade,r,b,lo,hi,-depth,-.27);
      for(const [x,u] of [[l,a],[r,b]]){
        if(x===u)continue;
        const p=(v,h)=>west.point(v,h,v===x?out:-.27);
        batch.quad(m,p(x,lo),p(u,lo),p(u,hi),p(x,hi));
        batch.quad(shade,p(x,hi),p(u,hi),west.point(u,hi,-depth),west.point(x,hi,-depth));
      }
    }
  }
  // Recess the sectional panels behind the guides. A narrow vision
  // strip borrows the dark glass of the berth doors. Its height and
  // module on the pickup side are estimates.
  function loadingDoor(l,r){
    const a=l+.12,b=r-.12;
    const step=(lintel-.38-loadingGrade-.09)/5;
    for(let i=0;i<5;i++){
      const h=loadingGrade+.09+step*i;
      if(i===2){
        west.panel(sectional,a,b,h,h+step,-1.224);
        for(let j=1;j<4;j++){
          const x=a+(b-a)*j/4;
          west.box(metal,x-.038,x+.038,h,h+step,-1.235,-1.15);
        }
      }else west.panel(reveal,a,b,h,h+step,-1.21);
      west.box(metal,a,b,h,h+.055,-1.23,-1.16);
    }
    west.box(shade,a,b,lintel-.38,lintel-.23,-1.24,-.26);
  }
  let last=.58;
  for(let u=4;u<west.length;u+=8){
    const l=u-2.34,r=u+2.34;
    jamb(last,l);
    // A level concrete throat meets the apron. Keep the roll-up
    // leaves in shadow behind the flashing and folded jamb returns.
    west.box(shade,l,r,apron,loadingGrade,-depth,0);
    west.box(dark,l,r,loadingGrade,lintel-.23,-depth,-1.24);
    loadingDoor(l,r);
    for(const x of [l,r]){
      west.box(shade,x-.086,x+.086,loadingGrade,lintel-.23,-1.24,.04);
      west.box(metal,x-.11,x+.11,loadingGrade,lintel-.23,-.19,.09);
    }
    west.box(shade,l,r,loadingGrade,loadingGrade+.10,-1.23,-1.13);
    last=r;
  }
  jamb(last,west.length);
  const service=local(19.68,serviceEnd,serviceFace,serviceEnd);
  service.box(shade,0,service.length,apron,1.43,-.58,0);
  // Keep both end-wall openings from the north view. Align the
  // upper slot with the recessed course around the outside corner.
  let bottom=1.43;
  for(const [lo,hi] of [[4.4,5.12],[sill,head]]){
    service.box(courses,0,service.length,bottom,lo,-.58,.12);
    service.box(courses,0,3.58,lo,hi,-.58,0);
    service.box(courses,6.78,service.length,lo,hi,-.58,0);
    lights(service,3.58,6.78,lo,hi,.58);
    bottom=hi;
  }
  service.box(courses,0,service.length,bottom,serviceEave,-.58,.12);
  for(const u of [0,service.length-.19]){
    service.box(metal,u,u+.19,1.43,serviceEave-.3,-.56,.17);
  }
  serviceCourt(box,apron,{shade,metal,dark,trim,panels});
  quayAnnex(frame,local,box,apron,{metal,trim,shade,dark,membrane,cladding,shutter});
  return eaves;
}

// Service building beyond the fixed boarding link. In the Esri aerial
// the dark roof runs from berth station 328 to 350 m. A shorter pale
// roof ties it into the annex. Estimate the vents, height and recessed
// loading bays from the adjoining silver service elevations.
export function buildBerthWing(edge,wall,solid,base,sun){
  const p=(s,d,h)=>edge.point(s,h,-d);
  const box=(mat,a,b,l,r,y,h)=>edge.box(mat,a,b,y,h,-r,-l);
  const batch=edge.batch;
  const skin=passengerMetal(solid,base,7.64,true);
  skin.color.set('#dbe1e3');
  skin.emissive.set('#343e43');
  const plinth=solid('#898a84'),steel=solid('#65757b'),trim=solid('#c5cccb');
  const shadow=solid('#28363b'),blade=solid('#47595e'),roof=solid('#798081',.92);
  roof.map=new TextureLoader().load(new URL('./textures/observatory-roof-membrane.webp',import.meta.url).href);
  roof.map.colorSpace=SRGBColorSpace;
  roof.map.wrapS=roof.map.wrapT=RepeatWrapping;
  roof.map.repeat.setScalar(.18);
  roof.map.rotation=-Math.atan2(edge.tz,edge.tx);
  roof.map.anisotropy=4;
  roof.userData.groundTiling=true;
  const cowls=[[341.5,23,.72],[341.5,27.8,.82],[341.5,32.6,.72],[331.7,27.8,.44]];
  const cover=[];
  for(const [s,d,r] of cowls){
    const a=p(s-r,d-r,8.62),b=p(s+r,d-r,8.62),c=p(s+r,d+r,8.62),e=p(s-r,d+r,8.62);
    cover.push(...a,...b,...c,...a,...c,...e);
  }
  const [x,,z]=p(327,36,7.84);
  const shadowMap=GroundSunMask.fromTriangles([[cover,'white']],{
    ...sun,origin:[x,z],size:[17,25],referenceHeight:7.84
  },12);
  shadowMap.apply(roof,new Vector3(1,0,0));
  const door=passengerMetal(solid,.14,4.26,false);
  door.color.set('#93a3a7');
  // The step back from the old sill leaves room for the boarding
  // gallery and a continuous unloading strip on the water side.
  box(skin,322.18,328.42,21.1,34.15,base,5.36);
  box(plinth,322.18,328.42,21.04,34.21,base,.58);
  box(shadow,322.18,328.42,20.94,34.31,5.33,5.56);
  box(trim,322.18,328.42,20.84,34.41,5.56,5.74);

  const outline=[[328,20.4],[350.3,20.4],[350.3,35.2],[328,35.2]];
  const corners=outline.map(([s,d])=>{
    const [x,,z]=p(s,d,base);
    return [x,z];
  });
  for(const [i,start] of corners.entries()){
    const w=wall(start,corners[(i+1)%4]);
    const n=i%2 ? 3 : 5;
    const pitch=w.length/n;
    for(let j=0;j<n;j++){
      const a=j*pitch,b=a+pitch;
      const loading=(i===0 && (j===1||j===2)) || (i===2 && j===3);
      if(loading){
        // Deep reveals, including a return above the door. Keep the
        // threshold and the folded canopy behind the vehicle lane.
        w.box(shadow,a,b,base,4.52,-1.14,-1.04);
        w.panel(door,a+.41,b-.41,.14,4.26,-1.02);
        w.box(plinth,a,b,base,.14,-1.04,.02);
        for(const l of [a,b-.34]){
          w.box(skin,l,l+.34,.14,4.52,-1.04,0);
          w.box(steel,l-.025,l+.365,.14,.76,-.34,.04);
        }
        w.box(shadow,a,b,4.32,4.52,-1.06,.91);
        w.box(trim,a,b,4.51,4.64,-.06,.98);
        w.box(steel,a,b,4.64,4.78,-.04,.84);
        w.box(trim,a,b,4.78,4.83,-.04,.88);
        for(const x of [a+.29,b-.29])
          beam(batch,steel,w.point(x,3.84,.04),w.point(x,4.35,.78),.09);
      }else{
        w.box(plinth,a,b,base,.58,-.44,.042);
        w.box(skin,a,b,.58,4.52,-.42,0);
      }
      // A recessed ventilation band below the parapet returns around
      // the outer corner. Use individual sloping blades over a dark core.
      if(i!==3 && (i===1 || j%2===0)){
        w.box(skin,a,b,4.52,5.28,-.42,0);
        w.box(shadow,a,b,5.28,6.88,-.44,-.36);
        for(const x of [a,b-.32])w.box(skin,x,x+.32,5.28,6.88,-.4,0);
        for(let k=0;k<9;k++){
          const h=5.31+k*.17;
          const at=(x,t)=>w.point(x,h+.12*t,-.055-.21*t);
          batch.quad(blade,at(a+.32,0),at(b-.32,0),at(b-.32,1),at(a+.32,1));
          w.panel(steel,a+.32,b-.32,h-.033,h,-.055);
        }
        w.box(steel,a+.27,b-.27,5.21,5.3,-.42,.08);
        w.box(skin,a,b,6.88,7.56,-.42,0);
      }else w.box(skin,a,b,4.52,7.56,-.42,0);
      w.box(steel,a,a+.086,.58,7.55,-.03,.11);
      w.box(shadow,a,b,7.17,7.31,0,.13);
      w.box(trim,a,b,7.31,7.38,0,.17);
    }
  }
  // Two shallow falls meet at the centre drain. The folded dark
  // fascia below the bright coping remains visible from the ship.
  box(shadow,327.9,350.4,20.3,35.3,7.54,7.71);
  const top=(s,d)=>p(s,d,d===27.8?7.75:7.94);
  for(const d of [20.4,35.2]){
    batch.quad(roof,top(328,d),top(350.3,d),top(350.3,27.8),top(328,27.8));
    box(steel,328,350.3,d-.10,d+.10,7.71,8.06);
    box(trim,327.82,350.48,d-.18,d+.18,8.06,8.16);
  }
  for(const s of [328,350.3]){
    box(steel,s-.1,s+.1,20.3,35.3,7.71,8.06);
    box(trim,s-.18,s+.18,20.58,35.02,8.06,8.16);
  }
  // Three cowls across the roof and a smaller vent on its south half.
  for(const [s,d,r] of cowls){
    box(steel,s-r,s+r,d-r,d+r,7.74,8.14);
    box(shadow,s-r+.1,s+r-.1,d-r+.1,d+r-.1,8.14,8.54);
    box(trim,s-r,s+r,d-r,d+r,8.54,8.62);
    const ring=(a,h)=>[[-a,-a],[a,-a],[a,a],[-a,a]].map(([u,v])=>p(s+u,d+v,h));
    const bottom=ring(r,8.62),lid=ring(.73*r,8.92);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      batch.quad(steel,bottom[i],bottom[j],lid[j],lid[i]);
    }
    batch.quad(trim,...lid);
  }
}
