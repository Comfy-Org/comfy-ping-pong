import {passengerEnd} from './CruisePassengerWalk.js';
import {beam} from './WaterfrontFixtures.js';

// Pier 27, using the same station frame as the plaza and passenger drive.
// Esri World Imagery and the 2023 aerial published by SFist show separate
// roofs around an open service court. The dockside photograph in Forever
// Karen's San Francisco cruise port guide shows the loading bays below the
// long strip of glass. Roof breaks, sill heights and spans are estimates.
// The aerial shows a narrower central roof between two recessed plant
// courts, continuing into the north service wing. Stations follow the
// terminal survey. Screen heights and equipment profiles are estimates.
function serviceRoof(box, {panels,membrane,trim,shade,metal,dark}) {
  const left=9.32,right=19.1,cap=13.45;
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
  // The lower cap steps down at the last column. Keep its edge distinct
  // from the open pickup canopy and the taller waterside hall.
  box(shade,9.23,19.78,117.8,161.6,11.60,11.84);
  box(membrane,9.24,19.78,117.8,161.6,11.84,11.90);
  for(const x of [9.24,19.78]){
    box(trim,x-.08,x+.08,117.8,161.6,11.79,12.08);
    box(metal,x-.13,x+.13,117.8,161.6,12.08,12.16);
  }
  for(const d of [117.8,161.6])box(trim,9.11,19.91,d-.08,d+.08,11.79,12.16);
}

export function buildTerminalQuay(batch,frame,local,solid,materials){
  const {metal,shade,dark,seal,trim,sidingMetal,plaza,concrete,membrane}=materials;
  const apron=.055, end=132, top=13.96;
  const box=(m,x1,x2,d1,d2,y1,y2)=>frame.box(m,x1,x2,y1,y2,-d2,-d1);
  const glass=plaza.apply(solid('#365665',.28),{strength:.42,blur:.29});
  const light=plaza.apply(solid('#93b6bd',.30),{strength:.38,blur:.3});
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
  function loadingBay(w,center,width,height){
    const a=center-width/2,b=center+width/2;
    w.box(dark,a-.16,b+.16,apron,height+.17,-.28,.08);
    w.panel(shutter,a,b,apron,height,.09);
    for(let y=.6;y<height;y+=.53)w.panel(shade,a,b,y,y+.033,.10);
    for(const x of [a,b])w.box(metal,x-.07,x+.07,apron,height,.06,.20);
  }

  // The waterside elevation is a band of high windows over a solid
  // freight wall. Keep the glazed corner facing the plaza transparent.
  const quay=local(39,21.5,39,end);
  quay.box(panels,0,quay.length,apron,top+.13,-.32,0);
  ribbon(quay,7.54,13.48,1.54,glass);
  quay.box(metal,0,quay.length,7.21,7.53,0,.16);
  for(let i=0;i<10;i++){
    const center=(i+.5)*quay.length/10;
    loadingBay(quay,center,4.05,4.48);
    if(i>0)quay.box(metal,center-3.56,center-2.18,apron,2.48,0,.06);
  }
  const rear=local(39,end,19.1,end);
  rear.box(panels,0,rear.length,apron,top+.08,-.23,0);
  ribbon(rear,7.54,13.48,1.56,glass);
  for(const x of [5.5,14.4])loadingBay(rear,x,5.85,4.90);
  box(panels,19.1,19.32,70.5,end,11.66,top+.06);

  // Enclosed boarding gallery projecting over the quay. Its roof turns
  // down the side of the court to the lower building at the end.
  const gallery=local(41.48,71.25,41.48,192.95);
  const floor=6.20,cap=9.90;
  box(shade,38.4,41.48,71.25,192.95,floor-.40,floor);
  box(panels,38.4,41.48,71.25,192.95,floor,floor+.88);
  box(seal,38.4,41.48,71.25,192.95,floor+.88,cap);
  box(panels,38.4,41.48,71.21,71.25,floor,cap);
  box(trim,41.46,41.62,71.20,192.99,cap-.22,cap+.04);
  ribbon(gallery,floor+.88,cap-.14,2.05,light);
  ribbon(local(38.4,184,38.4,end),floor+.88,cap-.14,2.05,glass);
  flatRoof(38.32,41.59,71.16,193,cap);
  for(let i=0;i<=14;i++){
    const d=71.6+i*8.6;
    box(shade,40.86,41.22,d-.17,d+.17,apron,floor-.37);
    box(metal,38.48,41.46,d-.15,d+.15,floor-.64,floor-.39);
    if(i>=8)box(shade,38.62,38.93,d-.17,d+.17,apron,floor-.37);
  }
  // Two taller truss frames above the boarding passage.
  for(const d of [139,171]){
    const point=(x,y,s)=>frame.point(x,y,-(d+s));
    for(const x of [38.62,41.23]){
      for(const s of [-1.6,1.6])box(metal,x-.12,x+.12,d+s-.12,d+s+.12,apron,14.62);
      for(const s of [-1,1])beam(batch,metal,point(x,10.05,s*1.6),point(x,14.46,-s*1.6),.13);
    }
    box(metal,38.5,41.35,d-1.74,d+1.74,14.42,14.69);
  }

  // Continue the aluminum courses around the end of the arcade. Keep
  // the five existing door stations, but build real recesses and a
  // recessed plinth in place of the continuous solid west wall.
  serviceRoof(box,{panels,membrane,trim,shade,metal,dark});
  box(panels,10.05,19.68,passengerEnd,161.5,apron,11.60);
  box(sidingMetal,6.9,10.05,117.45,117.62,apron,11.87);
  const west=local(9.32,161.5,9.32,117.62);
  const lintel=5.42;
  west.box(panels,0,west.length,lintel,11.60,-.74,0);
  for(const h of [5.58,8.64,11.41]){
    west.box(shade,0,west.length,h,h+.07,-.02,.04);
    west.box(metal,0,west.length,h+.07,h+.15,-.02,.09);
  }
  function jamb(a,b){
    west.box(shade,a,b,apron,1.43,-.74,-.075);
    west.box(panels,a,b,1.43,lintel,-.74,0);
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
  for(const h of [4.4,8.5])service.panel(shade,3.7,6.66,h,h+.64,.04);
  // Detached plant on the lower quay.
  {
    const d=163,h=apron;
    box(shade,9.7,18.82,d,d+8,h-.29,h+.31);
    for(const x of [10.12,14.54]){
      box(metal,x,x+3.71,d+.4,d+7.6,h+.31,h+1.34);
      box(shade,x+.11,x+3.6,d+.63,d+7.37,h+1.34,h+1.42);
    }
  }
  box(panels,19.68,38.4,184,197.06,apron,6.46);
  flatRoof(19.68,38.4,184,197.06,6.47);
  const outboard=local(38.4,197.06,19.68,197.06);
  for(const x of [4,13])loadingBay(outboard,x,4.25,4.8);
  box(concrete,19.68,38.4,end,184,.035,.051);
}
