import {passengerEnd,passengerMetal} from './CruisePassengerWalk.js';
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
function serviceRoof(box, {panels,membrane,trim,shade,metal,dark}) {
  const left=9.32,right=19.1,cap=serviceEave+.35;
  for(const [a,b] of [[37,40],[54,96],[110,117.8]]){
    box(panels,left,right,a,b,11.89,cap);
    box(membrane,left,right,a,b,cap,cap+.08);
    for(const x of [left,right])box(trim,x-.085,x+.085,a,b,cap-.13,cap+.15);
    for(const d of [a,b])box(trim,left,right,d-.07,d+.07,cap-.13,cap+.15);
  }
  // Lower decks carry the equipment. Clear the folded edges of both
  // adjacent roof sheets without floating the housings above them.
  for(const [a,b] of [[40,54],[96,110]]){
    box(shade,left,right,a,b,11.88,12.43);
    for(const x of [left,right]){
      box(panels,x-.08,x+.08,a,b,12.4,cap-.2);
      box(trim,x-.12,x+.12,a,b,cap-.2,cap-.09);
    }
    const front=a===40?45:105;
    box(metal,left+.56,right-.56,front,front+4.45,12.43,13.66);
    box(trim,left+.51,right-.51,front-.06,front+4.51,13.66,13.78);
    if(a===96){
      for(const x of [10.32,14.6])for(const d of [97.1,100.62]){
        box(metal,x,x+3.35,d,d+3.11,12.43,13.14);
        box(dark,x+.18,x+3.17,d+.21,d+2.9,13.14,13.20);
        for(let i=1;i<4;i++)box(trim,x+.18,x+3.17,d+i*.76,d+i*.76+.055,13.20,13.25);
      }
    }
  }
  // The SFist aerial shows the narrow roof continuing at the same
  // level after the second well. Only the duct run on its east side
  // steps up. Keep the west eave above the end of the pickup canopy.
  const step=117.8,tip=161.6,east=19.78;
  box(shade,left,east,step,tip,cap-.37,cap);
  box(membrane,left,east,step,tip,cap,cap+.08);
  for(const x of [left,east]){
    box(dark,x-.075,x+.075,step,tip,cap-.42,cap-.21);
    box(panels,x-.14,x+.14,step,tip,cap-.24,cap+.12);
    box(trim,x-.20,x+.20,step,tip,cap+.12,cap+.21);
  }
  box(panels,left,east,tip-.14,tip+.14,cap-.24,cap+.12);
  box(trim,left-.20,east+.20,tip-.20,tip+.20,cap+.12,cap+.21);

  // The raised strip turns west around the plant pad. A line of
  // separate hoods breaks the skyline in the view from the parking
  // court. The pitch and rise above the roof are visual estimates.
  const base=cap+.08;
  for(const [l,a,b] of [[15.63,117.8,135],[13.9,135,144]]){
    box(dark,l,right,a,b,base,base+.14);
    box(panels,l,right,a,b,base+.14,base+.48);
    box(trim,l-.07,right+.07,a,b,base+.48,base+.56);
  }
  for(const d of [136,139.55]){
    box(metal,14.54,17.04,d,d+3,base+.56,base+1.09);
    box(trim,14.49,17.09,d-.05,d+3.05,base+1.09,base+1.18);
    box(dark,14.81,16.77,d+.34,d+2.66,base+1.18,base+1.21);
  }
  for(let i=0;i<13;i++){
    const d=118.8+2*i;
    box(metal,17.61,18.45,d-.33,d+.33,base+.56,base+1.84);
    box(dark,17.55,18.51,d-.38,d+.38,base+1.84,base+2.11);
    box(trim,17.37,18.69,d-.55,d+.55,base+2.11,base+2.26);
  }
}

export function buildTerminalQuay(batch,frame,local,solid,materials,quayWindows){
  const {metal,shade,dark,trim,sidingMetal,plaza,concrete,membrane}=materials;
  const apron=.045, end=132, top=13.96;
  const box=(m,x1,x2,d1,d2,y1,y2)=>frame.box(m,x1,x2,y1,y2,-d2,-d1);
  const glass=plaza.apply(solid('#477580',.28),{strength:.42,blur:.29});
  const light=plaza.apply(solid('#93b6bd',.30),{strength:.38,blur:.3});
  glass.emissive.set('#253d45');
  const shutter=solid('#788185');
  const panels=sidingMetal.clone();
  panels.color.set('#cdd2d1');
  panels.emissive.set('#414854');

  function flatRoof(l,r,a,b,y){
    box(shade,l,r,a,b,y-.22,y);
    box(membrane,l,r,a,b,y,y+.06);
    for(const x of [l,r])box(trim,x-.075,x+.075,a,b,y-.09,y+.27);
    for(const d of [a,b])box(trim,l,r,d-.075,d+.075,y-.09,y+.27);
  }
  function ribbon(w,sill,head,pitch,pane){
    const n=Math.ceil(w.length/pitch);
    w.panel(pane,0,w.length,sill,head,.012);
    for(let i=0;i<=n;i++){
      const x=w.length*i/n;
      w.box(metal,x-.032,x+.032,sill,head,.01,.105);
    }
    for(const y of [sill,(sill+head)/2,head])w.box(shade,0,w.length,y-.038,y+.038,0,.105);
  }
  // In the berth view the glazing runs right through the transfer stair
  // to the far corner. Set the inner wall back from the clear outer skin
  // so the frame and the roof soffit show in grazing views from the park.
  const liner=solid('#1d3041'),spandrel=solid('#334755');
  function hallReturn(w){
    quayWindows(w);
    w.panel(liner,0,w.length,8.25,13.86,-1.22);
    w.box(dark,0,.14,6.43,13.76,-1.22,-.04);
    w.panel(spandrel,0,w.length,6.43,8.25,-.32);
    w.box(shade,0,w.length,13.76,top,-1.24,.02);
    w.box(dark,0,w.length,12.92,13.76,-1.24,-.68);
    w.box(metal,0,w.length,8.17,8.25,-1.25,-.12);
    const count=Math.ceil(w.length/1.71);
    for(let i=1;i<count;i++){
      const x=w.length*i/count;
      w.box(shade,x-.044,x+.044,6.43,13.76,i%3 ? -.69 : -1.24,-.10);
      if(i%3===0)w.box(metal,x-.08,x+.08,8.25,13.76,-.43,-.34);
    }
  }

  // Four shutters precede the transfer stair in the berth photograph.
  // Keep the first opening on the lower quay behind the public fence.
  // The two sides of the stair have different estimated bay spacing.
  const cladding=passengerMetal(solid,apron,6.43);
  cladding.emissive.set('#525965');
  const sectional=plaza.apply(solid('#48585e',.43),{strength:.18,blur:.48});
  function freightWall(w,centers,width,corner=false){
    // Continuous folded sill around both elevations. The plaza corner
    // remains open behind the fins up to the first structural bay.
    const head=5.79;
    w.box(cladding,0,w.length,5.06,head,-.36,0);
    w.box(dark,0,w.length,head,5.91,-.36,.21);
    w.box(shade,0,w.length,5.91,6.43,-.36,.18);
    w.box(metal,0,w.length,6.31,6.40,.17,.26);
    if(!corner)hallReturn(w);
    for(const [i,center] of centers.entries()){
      const start=i ? (centers[i-1]+center)/2 : 0;
      const end=i+1<centers.length ? (center+centers[i+1])/2 : w.length;
      const a=center-width/2,b=center+width/2;
      for(const [l,r] of [[start,a],[b,end]]){
        w.box(cladding,l,r,.53,5.06,-.36,0);
        w.box(shade,l,r,apron,.53,-.36,-.035);
      }
      w.box(metal,start,start+.095,.52,head,-.05,.09);
      w.box(shade,a,b,apron,4.71,-.5,-.40);
      w.box(metal,a,b,4.71,5.06,-.42,.09);
      for(const x of [a,b])w.box(trim,x-.065,x+.065,apron,4.71,-.44,.065);
      for(let j=0;j<6;j++){
        const y=apron+j*.77;
        w.panel(j===0 ? shutter : sectional,a,b,y,y+.68,-.32);
        w.box(metal,a,b,y+.68,y+.77,-.34,-.26);
      }
      for(let j=1;j<4;j++){
        const x=a+width*j/4;
        w.box(metal,x-.036,x+.036,apron,4.67,-.32,-.24);
      }
      if(end-b>2.6){
        w.box(shutter,b+.76,b+2.18,apron,2.48,-.03,.09);
        w.panel(dark,b+.86,b+2.08,1.53,2.29,.16);
        w.box(shade,b+.55,b+2.4,head-1.04,head-.57,-.05,.06);
      }
    }
    w.box(metal,0,w.length,5.11,5.16,-.03,.065);
  }
  freightWall(local(39,3.4,39,21.5),[8.5],4.25,true);
  freightWall(local(39,21.5,39,end),[27.025,42,56.8,78,93.5,109,124.7].map(d=>d-21.5),4.25);
  freightWall(local(39,end,19.1,end),[4.975,14.925],5.85);
  box(panels,19.1,19.32,70.5,end,11.66,top+.06);

  const strut=(m,a,b,width)=>beam(batch,m,frame.point(a[0],a[2],-a[1]),frame.point(b[0],b[2],-b[1]),width);
  // The fixed gallery begins with a cantilevered run along the hall.
  // Beyond the corner its roof opens into a steel lattice over the court.
  // OSM 262476981 steps out to the gallery at d=71.23. Keep the
  // low roof independent of the main eave with a continuous shadow gap.
  const floor=6.20,cap=9.90,start=71.23,foot=start-9;
  box(shade,38.4,41.48,start,192.95,floor-.40,floor);
  box(panels,38.4,41.48,end,192.95,floor,floor+.88);
  // Recess the dark stair landing into the end of the cantilever.
  box(panels,39,39.25,start,start+.16,floor,cap);
  box(panels,41.26,41.48,start,start+.16,floor,cap);
  box(panels,39.25,41.26,start,start+.16,8.66,cap);
  box(shade,39.25,41.26,start+1.1,start+1.2,floor,8.66);
  box(glass,39.32,41.19,start+1.04,start+1.10,6.5,8.55);
  box(panels,38.4,41.48,192.79,192.95,floor,cap);
  const gallery=local(41.48,start,41.48,end);
  // The solid skirt reads as a row of pale panels below the dark
  // horizontal band. Carry the joints through the opaque upper bays.
  gallery.box(trim,0,gallery.length,floor,8.11,-.32,0);
  gallery.box(shade,0,gallery.length,8.02,8.11,0,.11);
  for(let i=1;i<38;i++){
    const x=gallery.length*i/38;
    const high=(x>10 && x<24) || x>52;
    gallery.box(metal,x-.044,x+.044,floor,high ? cap-.18 : 8.02,0,.075);
  }
  for(const [a,b,mat] of [[0,10,glass],[10,24,panels],[24,52,glass],[52,gallery.length,panels]]){
    if(mat===glass)ribbon(local(41.48,start+a,41.48,start+b),8.11,cap-.18,1.47,glass);
    else gallery.box(mat,a,b,8.11,cap-.18,-.32,0);
  }
  gallery.box(shade,0,gallery.length,cap-.18,cap,-.33,.12);
  // Recess the closed gallery against the hall. The face ends at
  // the lattice, with its taller glass returning down to the sill.
  flatRoof(38.92,41.96,start-.28,end,cap);
  box(shade,41.16,41.48,end-.15,end,7.08,cap);
  box(shade,39.0,41.16,start,end,cap-.20,cap-.14);
  box(dark,41.46,41.9,start-.18,end,cap-.33,cap-.18);
  box(trim,41.46,41.75,start,end,floor-.32,floor-.13);
  // Line the supports up with solid piers, never across a door.
  for(const d of [start,73.5,84,89,99.5,104,115,120,130]){
    box(metal,39,41.56,d-.13,d+.13,floor-.62,floor-.39);
    strut(shade,[39,d,4.88],[41.32,d,5.67],.16);
  }
  // The enclosed transfer stair meets the floor of the fixed gallery.
  const steps=36,run=(start-foot)/steps;
  for(let i=0;i<steps;i++){
    const d=foot+run*i,h=apron+(floor-apron)*(i+1)/steps;
    box(shade,39.25,41.26,d,d+run,h-.21,h);
  }
  for(const x of [39.25,41.26]){
    const p=(d,y)=>frame.point(x,y,-d);
    batch.quad(panels,p(foot,apron),p(start,5.82),p(start,7.4),p(foot,1.48));
    strut(metal,[x,foot,1.48],[x,start,7.4],.14);
  }
  batch.quad(shade,frame.point(39.25,apron,-foot),frame.point(41.26,apron,-foot),
    frame.point(41.26,5.82,-start),frame.point(39.25,5.82,-start));
  ribbon(local(41.48,end,41.48,192.95),7.08,cap-.16,1.85,light);
  ribbon(local(38.4,184,38.4,end),7.08,cap-.16,1.85,glass);
  for(const x of [38.52,41.36]){
    box(metal,x-.12,x+.12,end,192.95,cap-.17,cap+.12);
    for(let i=0;i<=7;i++){
      const d=end+8.65*i;
      box(shade,x-.14,x+.14,d-.16,d+.16,apron,floor-.37);
    }
  }
  for(let i=0;i<=28;i++){
    const d=end+i*60.8/28;
    box(trim,38.4,41.48,d-.065,d+.065,cap-.03,cap+.13);
  }

  // Dock photograph and SFist aerial: a separate glazed ship bridge
  // carried by three portal frames on the apron, not on the hall roof.
  // Its parked position, spans and headroom are estimates. Keep the
  // service lane under it and the quay edge at x > 54 clear.
  const bridge=plaza.apply(solid('#689ba3',.32),{strength:.42,blur:.36});
  bridge.emissive.set('#34535a');
  const near=130,far=178;
  const steel=solid('#c2cfd3',.46);
  steel.emissive.set('#515d68');
  box(shade,44,48,near,far,4.54,4.94);
  box(metal,44,48,near,far,8.64,8.88);
  for(let d=near;d<=far;d+=4)box(trim,43.91,48.09,d-.075,d+.075,8.88,9.02);
  // Tie the three lifting frames together over the parked passage.
  // The dockside view shows open steelwork above a narrow glazed tube.
  for(let d=near;d<=far;d+=8){
    box(steel,43.94,48.06,d-.074,d+.074,11.28,11.45);
    if(d<far)strut(metal,[44,d,11.35],[48,d+8,11.35],.11);
  }
  for(const x of [44,48]){
    const w=local(x,near,x,far);
    for(let i=0;i<6;i++){
      w.panel(i===0||i===5?light:bridge,i*8,i*8+8,4.94,8.64);
    }
    for(let i=0;i<=24;i++){
      const d=near+i*2;
      box(metal,x-.056,x+.056,d-.05,d+.05,4.89,8.77);
      if(i%4===0)box(trim,x-.075,x+.075,d-.065,d+.065,8.77,11.35);
    }
    const hand=x===44 ? -1 : 1;
    for(const h of [4.88,8.57,11.32])box(trim,x-.09,x+.09,near,far,h,h+.14);
    box(shade,x-.06,x+.06,near,far,8.22,8.57);
    // Tapered end braces fasten the glazed span to the portal feet.
    for(const d of [near,near+24,far])for(const sign of [-1,1]){
      if(d+sign*4<near || d+sign*4>far)continue;
      strut(steel,[x+hand*.10,d,4.94],[x+hand*.10,d+sign*2,8.65],.13);
      strut(steel,[x,d,11.35],[x,d+sign*4,8.87],.13);
    }
  }
  for(const d of [near,far]){
    box(bridge,44,48,d-.06,d+.06,4.94,8.64);
    for(const x of [44,46,48])box(trim,x-.065,x+.065,d-.12,d+.12,4.89,8.77);
  }
  for(const d of [near,154,far]){
    for(const s of [-1,1]){
      const z=d+s*1.34;
      box(steel,43.1,48.9,z-.10,z+.1,12.77,12.96);
      box(steel,43.1,48.9,z-.14,z+.14,14.8,15.09);
    }
    for(const x of [43.24,48.76]){
      box(steel,x-.17,x+.17,d-1.49,d+1.49,4.19,4.59);
      box(shade,x-.48,x+.48,d-1.84,d+1.84,apron,.48);
      for(const s of [-1,1]){
        const z=d+s*1.34;
        box(steel,x-.145,x+.145,z-.145,z+.145,.48,14.92);
        strut(trim,[x,z,12.05],[x,d-s*1.34,14.82],.14);
        strut(steel,[x,z,12.9],[46,z,14.92],.18);
      }
      box(steel,x-.16,x+.16,d-1.46,d+1.46,14.75,15.1);
    }
    if(d>near){
      box(steel,41.45,44.1,d-1.15,d+1.15,5.83,6.2);
      box(panels,41.48,44,d-1.15,d+1.15,6.2,8.84);
    }
    box(steel,43.1,48.9,d-.18,d+.18,4.26,4.58);
  }

  // Continue the aluminum courses around the end of the arcade. Keep
  // the five existing door stations, but build real recesses and a
  // recessed plinth in place of the continuous solid west wall.
  serviceRoof(box,{panels,membrane,trim,shade,metal,dark});
  const courses=passengerMetal(solid,1.06,serviceEave);
  courses.color.set('#b5cad8');
  box(courses,10.05,19.68,passengerEnd,161.5,apron,serviceEave);
  box(sidingMetal,6.9,10.05,117.45,117.62,apron,11.87);
  box(courses,9.32,10.05,passengerEnd,117.8,11.87,serviceEave);
  const west=local(9.32,161.5,9.32,117.62);
  const lintel=5.42;
  // Carry the end wall's punched lights into the loading elevation.
  // Keep deep reveals in the upper courses behind the projecting cap.
  const sill=8.68,head=9.55;
  west.box(courses,0,west.length,lintel,sill,-.74,0);
  west.box(courses,0,west.length,head,serviceEave,-.74,0);
  let prior=0;
  for(const center of [4,12,28,36]){
    const a=center-1.64,b=center+1.64;
    west.box(courses,prior,a,sill,head,-.74,0);
    west.box(shade,a,b,sill,head,-.74,-.28);
    west.panel(glass,a+.06,b-.06,sill+.055,head-.055,-.26);
    west.box(metal,center-.038,center+.038,sill,head,-.27,-.14);
    west.box(trim,a-.05,b+.05,sill-.08,sill,-.31,.09);
    prior=b;
  }
  west.box(courses,prior,west.length,sill,head,-.74,0);
  for(let x=8;x<west.length;x+=8){
    west.box(shade,x-.056,x+.056,1.46,serviceEave,0,.046);
    west.box(metal,x-.028,x+.028,1.46,serviceEave,.046,.079);
  }
  for(const h of [5.58,8.44,11.41]){
    west.box(shade,0,west.length,h,h+.07,-.02,.04);
    west.box(metal,0,west.length,h+.07,h+.15,-.02,.09);
  }
  function jamb(a,b){
    west.box(shade,a,b,apron,1.43,-.74,-.075);
    west.box(courses,a,b,1.43,lintel,-.74,0);
    west.box(metal,a,b,1.41,1.52,-.10,.06);
  }
  let last=0;
  for(let u=4;u<west.length;u+=8){
    const l=u-1.90,r=u+1.90;
    jamb(last,l);
    west.box(dark,l,r,apron,lintel,-.74,-.56);
    west.panel(shutter,l+.10,r-.10,1.06,lintel-.13,-.50);
    for(let h=1.43;h<lintel-.13;h+=.36)west.panel(shade,l+.10,r-.10,h,h+.022,-.48);
    for(const x of [l,r])west.box(metal,x-.075,x+.075,apron,lintel,-.56,.06);
    west.box(shade,l,r,lintel-.12,lintel,-.57,.10);
    west.box(trim,l-.15,r+.15,lintel,lintel+.085,-.07,.36);
    last=r;
  }
  jamb(last,west.length);
  const service=local(19.68,161.5,9.32,161.5);
  for(const h of [4.4,8.5]){
    service.box(shade,3.58,6.78,h-.10,h+.74,0,.08);
    service.panel(glass,3.70,6.66,h,h+.64,.095);
    for(const x of [3.66,5.18,6.70])service.box(metal,x-.04,x+.04,h,h+.68,.08,.14);
    service.box(trim,3.52,6.84,h-.11,h-.03,.05,.20);
  }
  // Detached plant on the lower quay.
  {
    const d=163,h=apron;
    box(shade,9.7,18.82,d,d+8,h-.29,h+.31);
    for(const x of [10.12,14.54]){
      box(metal,x,x+3.71,d+.4,d+7.6,h+.31,h+1.34);
      box(shade,x+.11,x+3.6,d+.63,d+7.37,h+1.34,h+1.42);
    }
  }
  // The two recessed shutters sit under an independent low roof.
  // Recess and head heights estimated from the dockside view.
  const rear=local(38.4,197.06,19.68,197.06);
  box(cladding,19.68,38.4,184,196.32,apron,6.47);
  rear.box(cladding,0,rear.length,4.93,6.47,-.74,0);
  rear.box(shade,0,rear.length,6.19,6.34,-.06,.11);
  const recess=.54,halfDoor=2.125;
  function rearPier(left,right){
    rear.box(cladding,left,right,.44,4.93,-.74,0);
    rear.box(shade,left,right,apron,.44,-.74,-.07);
  }
  let previous=0;
  for(const center of [4,13]){
    const a=center-halfDoor,b=center+halfDoor;
    rearPier(previous,a);
    rear.box(dark,a,b,4.8,4.93,-.74,.08);
    rear.panel(shutter,a,b,apron,4.8,-recess);
    for(let i=1;i<10;i++)rear.panel(shade,a,b,i*.48,i*.48+.036,-recess+.01);
    for(const u of [a,b])rear.box(metal,u-.065,u+.065,apron,4.93,-recess,.06);
    previous=b;
  }
  rearPier(previous,rear.length);
  flatRoof(19.68,38.4,184,197.06,6.47);
  box(concrete,19.68,38.4,end,184,.035,.051);
}
