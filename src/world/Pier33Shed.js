import * as THREE from 'three';
import { freightQuay, wiredPanel } from './PierFreightShed.js';
import { archedBay } from './PierOne.js';

// Keep the aggregate on the diffuse channel. Modulate the courtyard
// bounce with courses of board-formed concrete and shade below the coping.
function courtFinish(height){
  const tile=document.createElement('canvas');
  tile.width=tile.height=512;
  const ctx=tile.getContext('2d');
  ctx.fillStyle='#ddd';
  ctx.fillRect(0,0,512,512);
  for(let i=0;i<48;i++){
    const y=Math.round(i*512/48);
    for(let j=-1;j<4;j++){
      const value=Math.round(216+10*Math.sin(i*32+j*7));
      ctx.fillStyle=`rgb(${value},${value},${value})`;
      const x=j*128+(i%3)*43;
      ctx.fillRect(x,y,128,11);
      ctx.fillStyle='rgba(38,32,27,.18)';
      ctx.fillRect(x,y,1,11);
    }
    ctx.fillStyle=i%8===0?'#878178':'#bcb7af';
    ctx.fillRect(0,y,512,1);
  }
  const shade=ctx.createLinearGradient(0,0,0,52);
  shade.addColorStop(0,'rgba(31,27,24,.85)');
  shade.addColorStop(1,'rgba(31,27,24,0)');
  ctx.fillStyle=shade;
  ctx.fillRect(0,0,512,52);
  const finish=new THREE.CanvasTexture(tile);
  finish.wrapS=THREE.RepeatWrapping;
  finish.repeat.set(1/9,1/height);
  finish.colorSpace=THREE.SRGBColorSpace;
  finish.anisotropy=4;
  return finish;
}

// Port historic district survey, section 7, pp. 101–102 and 106–107.
// The sheds flanking the landing share the eight square roof monitors,
// roll-up doors and steel sash. The landing photograph guides the paired
// lights. Heights, setbacks and bay pitch are estimates in metres.
// Both roof edges run from shore to bay. Pier 33 has an extra joint.
export function buildSlipShed(batch,wall,glass,finish,near,far,quayCorner,connector) {
  const landSouth=near[0], landNorth=far[0], tipSouth=near.at(-1), tipNorth=far.at(-1);
  const pier33=near.length===3;
  const quayNorth=pier33?far[1]:landNorth;
  const south=wall(landSouth,tipSouth), north=wall(tipNorth,quayNorth);
  const end=wall(tipSouth,tipNorth), eave=8.3;
  const mid=(a,b)=>a.map((n,i)=>(n+b[i])/2);
  const mix=(a,b,t)=>a.map((n,i)=>n+(b[i]-n)*t);
  const at=(w,x,d)=>{const [u,,v]=w.point(x,0,d);return [u,v]};
  const raised=([x,z],h)=>[x,h,z];
  const {concrete,frame:sill,reveal:shade,shutter,slat:sash,cap,roof,apron}=finish;
  // In the boarding view the high lights catch the sky above the
  // dark rollers. Reuse the port's fluted glass, with heavier vent bars.
  const wired=finish.wired.clone();
  wired.color.set('#a6b7c6');
  wired.emissive.set('#8998a3');
  function lights(w,left,right,lo,hi,column,rows=3,frame=sash){
    if(rows===4){
      wiredPanel(w,wired,(x,y)=>w.point(x,y,-.19),left,right,lo,lo,hi,column,5,rows);
      const vent=lo+(hi-lo)*.75;
      w.box(frame,left,right,vent-.045,vent+.045,-.185,-.045);
      for(const x of [left,right])w.box(frame,x-.044,x+.044,lo,hi,-.21,-.065);
    }else{
      glass.addPanel(w,[left,right],[lo,hi],{columns:[column,column+5],rows:[0,rows],
        depth:-.16,filter:[.66,.70,.67]});
    }
    for(let i=0;i<=5;i++){
      const x=left+(right-left)*i/5;
      w.panel(frame,x-.023,x+.023,lo,hi,-.12);
    }
    for(let j=0;j<=rows;j++){
      const y=lo+(hi-lo)*j/rows;
      w.panel(frame,left,right,y-.025,y+.025,-.115);
    }
  }
  // The queue looks directly at the Pier 31 loading wall. The 2019
  // dock view and August 2024 approach show paired tall lights, clipped
  // shutters and a continuous concrete pour line under the heads.
  // In the boarding-line photograph, the sash pairs sit over the piers
  // between shutters. The half pairs at the two ends keep the same pitch.
  // Door colours and the height of the dark inset panels are estimates.
  // Use the existing steel rib profile at a constant pitch, with
  // edge occlusion running from the guides to the middle of each roll.
  // Horizontal UVs span a door and vertical UVs stay in metres.
  const rollFinish=(color,bounce)=>{
    const mat=shutter.clone();
    mat.color.set(color);
    mat.emissive.set(bounce);
    mat.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec2 rollUV;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>','#include <begin_vertex>\n rollUV=uv;');
      shader.fragmentShader='varying vec2 rollUV;\n'+shader.fragmentShader.replace(
        '#include <opaque_fragment>',`
          float jamb=min(rollUV.x,1.-rollUV.x);
          float course=floor(rollUV.y/.146);
          float tone=fract(sin(course*17.23)*1937.);
          outgoingLight*=(.92+.14*tone)*mix(.38,1.,smoothstep(0.,.105,jamb))
                        *mix(.32,1.,smoothstep(.12,1.08,rollUV.y));
          #include <opaque_fragment>`);
    };
    return mat;
  };
  function curtain(w,mat,left,right,bottom,head,d){
    w.panel(mat,left,right,bottom,head,d);
    batch.surfaceUVs??=new Map();
    if(!batch.surfaceUVs.has(mat))batch.surfaceUVs.set(mat,[]);
    const height=head-bottom;
    batch.surfaceUVs.get(mat).push(0,height,1,height,1,0,0,height,1,0,0,0);
  }
  const oxide=rollFinish('#845047','#6a3c35');
  const faded=rollFinish('#906d60','#67463d');
  const grey=rollFinish('#656564','#454344');
  const courses=courtFinish(eave);
  // SF Tourism Tips boarding-line photo. The closed bays read as
  // alternating bands of weathered steel below a deep lintel shadow.
  const recess=shade.clone();
  recess.color.set('#282529');
  // The approach looks straight across at the darker lower band of
  // Pier 31. Carry the lintel shadow and sill returns across each bay.
  const steel=sash.clone();
  steel.color.set('#343a3b');
  steel.emissive.set('#393432');
  const band=concrete.clone();
  band.color.set('#918c81');
  band.emissive.set('#807c75');
  function freightLights(w,a,b,low,high,column){
    // Full depth jambs, grouped four-high lights and an inset upper
    // vent. The head and sill project past the face of the concrete.
    lights(w,a,b,low,high,column,4,steel);
    w.box(recess,a,b,high-.095,high,-.24,.015);
    w.box(sill,a-.08,b+.08,low-.12,low,-.23,.16);
    w.panel(shade,a-.06,b+.06,low-.20,low-.12,.016);
  }
  function loadingDoor(w,left,right,head,index){
    const bottom=.15,top=head-.42;
    const panel=index%5===2 ? grey : index%3===0 ? faded : oxide;
    curtain(w,panel,left,right,bottom,top,-.53);
    w.box(steel,left,right,bottom,bottom+.105,-.55,-.36);
    // Wide, faded belt across the older red doors. Leave the replacement
    // grey curtains uninterrupted, as in the view across the slip.
    if(panel!==grey){
      w.panel(band,left,right,1.16,1.45,-.51);
      w.box(recess,left,right,1.13,1.18,-.54,-.43);
    }
    w.box(recess,left,right,top,head,-.55,-.21);
    w.box(steel,left+.33,right-.33,head-.095,head,-.25,.045);
    w.box(shade,left,right,.095,.15,-.54,.014);
    for(const [x,dx] of [[left,.11],[right,-.11]]){
      w.panel(recess,x-.075,x+.075,.12,head,-.16);
      batch.quad(shade,w.point(x,.12,-.56),w.point(x+dx,.12,-.15),
        w.point(x+dx,head,-.15),w.point(x,head,-.56));
    }
  }
  function side(w,loading=false){
    const bays=Math.round(w.length/9.45), pitch=w.length/bays, head=loading?4.55:5.1;
    const low=loading?5.18:5.76, high=loading?7.26:7.51;
    const skin=loading?concrete.clone():concrete;
    if(loading){
      skin.emissiveMap=courses;
      skin.color.set('#9da09c');
      skin.emissive.set('#94938d');
      skin.userData.wallBasis=[w.tx,w.tz];
      // Shade the head of the continuous concrete pour below the
      // coping. Keep the bay and formwork pattern in wall metres.
      skin.onBeforeCompile=shader=>{
        shader.vertexShader='varying vec2 loadingUV;\n'+shader.vertexShader.replace(
          '#include <begin_vertex>','#include <begin_vertex>\n loadingUV=uv;');
        shader.fragmentShader='varying vec2 loadingUV;\n'+shader.fragmentShader.replace(
          '#include <opaque_fragment>',`
            float eaves=smoothstep(7.48,8.21,loadingUV.y);
            float foot=1.-smoothstep(.39,1.65,loadingUV.y);
            float course=fract(loadingUV.y*1.28);
            float form=fract(sin(floor(loadingUV.x*.38)+floor(loadingUV.y*1.28)*19.)*317.);
            outgoingLight*=.98+.07*form-.45*eaves-.22*foot-.06*(1.-smoothstep(0.,.12,course));
            #include <opaque_fragment>`);
      };
    }
    w.box(skin,0,w.length,head,low,-.26,0);
    w.box(skin,0,w.length,high,eave,-.26,0);
    if(loading){
      // Step the head back under the light projecting cap. Keep the
      // high openings in the shadow of the continuous eave.
      w.box(band,0,w.length,eave-.52,eave-.22,-.02,.06);
      w.box(shade,0,w.length,eave-.22,eave-.18,-.02,.20);
      w.box(band,0,w.length,head,head+.19,-.02,.115);
      w.box(sill,0,w.length,head+.19,head+.26,-.02,.14);
      w.panel(shade,0,w.length,head+.26,head+.29,.01);
    }else w.box(sill,0,w.length,low-.12,low,-.25,.12);
    w.box(sill,0,w.length,eave-.18,eave-.085,-.25,.15);
    w.box(cap,0,w.length,eave-.085,eave+.055,-.26,.25);
    for(let i=0;i<bays;i++){
      const a=i*pitch,b=a+pitch,center=(a+b)/2;
      const halfDoor=loading?1.86:(i%4===1?1.66:2.23), left=center-halfDoor,right=center+halfDoor;
      for(const [start,stop] of [[a,left],[right,b]]){
        w.box(skin,start,stop,.052,head,loading?-.60:-.33,0);
        w.box(sill,start,stop,.067,.48,-.10,.10);
        if(loading){
          w.box(band,start,stop,.48,1.12,-.02,.04);
          w.panel(sill,start,stop,3.98,4.03,.012);
          w.panel(sill,start,stop,1.93,1.96,.012);
        }
      }
      // Carry the sill through the reveal to close the gap under the door.
      w.box(shade,left,right,.02,.12,loading?-.6:-.33,.04);
      if(loading)loadingDoor(w,left,right,head,i);
      else{
        w.panel(shutter,left,right,.12,head,-.29);
        w.box(shade,left,right,head-.17,head,-.30,-.025);
        for(const x of [left,right])w.box(sash,x-.042,x+.042,.054,head,-.29,-.11);
      }
      const bevel=loading?.31:.30,depth=loading?-.53:-.29;
      for(const [x,dx] of [[left,bevel],[right,-bevel]]){
        batch.triangle(skin,w.point(x,head,0),w.point(x,head-bevel,0),w.point(x+dx,head,0));
        batch.quad(shade,w.point(x,head-bevel,0),w.point(x+dx,head,0),
          w.point(x+dx,head,depth),w.point(x,head-bevel,depth));
      }
      const width=loading?2.31:pitch*.245;
      const margin=loading?.42:(pitch-width*2-.48)/2;
      const l=a+margin,r=b-margin;
      for(const [start,stop] of [[a,l],[l+width,r-width],[r,b]])
        w.box(skin,start,stop,low,high,-.26,0);
      const bank=loading ? freightLights : lights;
      bank(w,l,l+width,low,high,10*i);
      bank(w,r-width,r,low,high,10*i+5);
    }
  }
  // NPS visitor court view, looking past the white tensile roof. The
  // sash pairs straddle solid piers between freight openings. Pitch, door
  // depths and the extent of the painted dado are photo estimates.
  function courtWall(w){
    const recess=shade.clone();
    recess.color.set('#252427');
    const cast=concrete.clone(), paint=concrete.clone();
    cast.color.set('#a29d90');
    cast.emissive.set('#a7a294');
    cast.emissiveIntensity=.53;
    cast.emissiveMap=paint.emissiveMap=courses;
    paint.color.set('#f3f2ee');
    paint.emissive.set('#c7c8cb');
    paint.emissiveIntensity=.53;
    const pale=rollFinish('#d0cfcd','#bdbcb9');
    const roll=rollFinish('#827d79','#736966');
    for(const mat of [cast,paint])mat.userData.wallBasis=[w.tx,w.tz];
    const bays=18, pitch=w.length/bays, low=5.06, high=7.33;
    w.box(cast,0,w.length,high,eave,-.28,0);
    w.panel(shade,0,w.length,eave-.31,eave-.17,.01);
    w.box(sill,0,w.length,eave-.17,eave-.06,-.24,.19);
    w.box(cap,0,w.length,eave-.06,eave+.08,-.28,.31);
    let jamb=0,pier=0;
    function infill(a,b){
      w.box(cast,a,b,.04,low,-.68,0);
      w.box(sill,a,b,.05,.34,-.07,.06);
      const from=Math.max(28.5,a), to=Math.min(72,b);
      if(to>from)w.panel(paint,from,to,.34,3.14,.012);
      w.panel(sill,a,b,3.68,3.72,.01);
    }
    function sashBank(a,b,column){
      w.box(cast,pier,a,low,high,-.28,0);
      lights(w,a,b,low,high,column,4,steel);
      w.box(shade,a,b,high-.09,high,-.21,.025);
      w.panel(shade,a-.05,b+.05,low-.20,low-.10,.012);
      w.box(sill,a-.07,b+.07,low-.10,low,-.21,.16);
      pier=b;
    }
    for(let i=0;i<bays;i++){
      // The boarding-line view shows higher, square-headed openings
      // interrupting the clipped doors beyond the white wall. The first
      // follows the third grey shutter. Repeats farther out are estimates.
      const tall=i===6||i===10||i===14;
      const center=(i+.81)*pitch,head=tall?6.28:4.58;
      const half=tall?3.08:i===1?2.70:i===bays-1?1.78:2.04;
      const left=center-half,right=center+half;
      infill(jamb,left);
      jamb=right;
      const offset=tall?4.82:4.15;
      sashBank(center-offset-1.16,center-offset+1.16,i*10);
      if(tall){
        w.box(cast,pier,left,low,high,-.68,0);
        w.box(paint,left,right,head,high,-.68,.03);
        w.box(sill,left-.22,right+.22,head-.07,head+.09,-.16,.14);
        for(const x of [left-.15,right+.15])w.box(sill,x-.15,x+.15,.06,high,-.12,.09);
        pier=right;
      }else w.box(cast,left,right,head,low,-.68,0);
      if(center+offset+1.16<w.length)sashBank(center+offset-1.16,center+offset+1.16,i*10+5);

      // Set the roll behind a deep return and carry the lintel shade
      // down the first few courses. Only the court door is part open.
      const bottom=i===1?1.94:.13;
      if(i===1){
        // Return the partially raised opening into the shed. The
        // service recess stays entirely behind the public wall line.
        const back=-3.4;
        w.box(band,left,right,.04,.125,back,-.68);
        w.box(recess,left,right,bottom,bottom+.16,back,-.59);
        for(const x of [left,right])w.box(band,x-.05,x+.05,.12,bottom,back,-.66);
        curtain(w,grey,left,right,.12,bottom,back);
      }
      w.box(shade,left,right,.04,.13,-.69,.01);
      curtain(w,i===2?pale:roll,left,right,bottom,head,-.58);
      w.box(recess,left,right,bottom,bottom+.09,-.60,-.48);
      w.box(recess,left,right,head-.21,head,-.62,-.13);
      w.panel(finish.darkDoor,left,right,head-.56,head-.21,-.566);
      if(tall){
        w.panel(finish.darkDoor,left,right,2.22,2.72,-.564);
        w.panel(shade,left,right,2.22,2.27,-.54);
      }
      for(const [x,dx] of [[left,.29],[right,-.29]]){
        if(!tall){
          batch.triangle(cast,w.point(x,head,0),w.point(x,head-.29,0),w.point(x+dx,head,0));
          batch.quad(shade,w.point(x,head-.29,0),w.point(x+dx,head,0),
            w.point(x+dx,head,-.58),w.point(x,head-.29,-.58));
        }
        // The white dado runs into the chamfered returns, stopping
        // at the steel guides rather than stretching across openings.
        const guide=x+dx*.54;
        const bevel=(mat,lo,hi)=>batch.quad(mat,w.point(x,lo,0),w.point(guide,lo,-.42),
          w.point(guide,hi,-.42),w.point(x,hi,0));
        if(x>=28.5 && x<=72){
          bevel(cast,.13,.34);
          bevel(paint,.34,3.14);
          bevel(cast,3.14,head-.29);
        }else bevel(cast,.13,head-.29);
        w.box(steel,guide-.055,guide+.055,.13,head-.29,-.61,-.41);
      }
    }
    infill(jamb,w.length);
    w.box(cast,pier,w.length,low,high,-.28,0);
  }
  if(pier33)courtWall(south);
  else side(south);
  side(north,!pier33);
  if(connector){
    // The last freight bay turns at the surveyed dogleg. Step up from
    // the shed at the return, below the white wing's parapet. Heights
    // and the flashing projection are photo estimates in metres.
    const top=8.94;
    batch.floor(roof,connector,top);
    for(let i=0;i<connector.length;i++){
      const w=wall(connector[i],connector[(i+1)%connector.length]);
      if(i===2)side(w,true);
      if(i===1){
        w.box(sill,0,w.length,.052,.48,-.16,.10);
        w.box(sill,0,w.length,5.41,5.53,-.16,.12);
        w.box(cap,0,w.length,eave-.085,eave+.055,-.16,.25);
      }
      w.box(concrete,0,w.length,i===0||i===2?eave:.05,top,-.24,0);
      w.box(sill,0,w.length,top-.17,top-.08,-.24,.11);
      w.box(cap,0,w.length,top-.08,top+.06,-.24,.19);
    }
  }
  if(pier33){
    const heel=wall(quayNorth,landNorth);
    heel.box(concrete,0,heel.length,.052,eave,-.15,0);
  }
  const back=wall(landNorth,landSouth);
  back.box(concrete,0,back.length,.052,eave,-.15,0);

  // A very shallow ridge drains both halves of the timber roof. Keep the
  // jog on the north edge where the shed joins the older bulkhead building.
  const ridge=near.map((p,i)=>mid(p,far[i])), crown=eave+.76;
  for(let i=0;i<ridge.length-1;i++){
    for(const rim of [near,far])batch.quad(roof,raised(rim[i],eave),raised(rim[i+1],eave),
      raised(ridge[i+1],crown),raised(ridge[i],crown));
  }
  for(const i of [0,ridge.length-1])batch.triangle(concrete,raised(near[i],eave),raised(ridge[i],crown),raised(far[i],eave));

  const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const first=length(ridge[0],ridge[1]), last=pier33?length(ridge[1],ridge[2]):0;
  for(let i=0;i<8;i++){
    // The first monitor appears over the white band in the NPS view.
    // Allow a full bay of plain roof at each end of Pier 33.
    const station=pier33 ? 31+i*(first+last-2*31)/7 : (i+.5)*first/8;
    const p=station<first ? mix(ridge[0],ridge[1],station/first)
      : mix(ridge[1],ridge[2],(station-first)/last);
    const axis=wall(p,[p[0]+south.tx,p[1]+south.tz]);
    // The low monitors of Pier 31 clear the coping from the queue.
    // Fit their two glazed banks and projecting caps to the dock view.
    const half=pier33?4.65:5.13, top=crown+(pier33?3.02:2.92);
    const base=top-(pier33?1.34:1.56), lip=pier33 ? .34 : .63;
    const square=r=>[[-r,r],[r,r],[r,-r],[-r,-r]].map(([x,d])=>at(axis,x,d));
    const corners=square(half), drip=square(half+lip), hip=square(half*.45);
    // A single shallow hipped cap replaces the intersecting box
    // strips. Mitre the soffit and fascia at the same four corners.
    const rise=.34;
    for(let j=0;j<4;j++){
      const k=(j+1)%4,w=wall(corners[j],corners[k]);
      const ring=(mat,inner,y,outer,h)=>batch.quad(mat,raised(inner[j],y),
        raised(inner[k],y),raised(outer[k],h),raised(outer[j],h));
      ring(shade,corners,top-.17,drip,top-.17);
      ring(cap,drip,top-.17,drip,top);
      ring(roof,drip,top,hip,top+rise);
      w.box(concrete,0,w.length,crown-.32,base,-.12,0);
      w.box(sill,0,w.length,base-.13,base,-.19,.13);
      w.box(shade,0,w.length,top-.32,top-.17,-.20,.025);
      const c=w.length/2,post=pier33?.12:.22;
      for(const x of [0,c,w.length]){
        w.box(cap,Math.max(0,x-post),Math.min(w.length,x+post),base,top-.17,-.22,0);
      }
      for(const [a,b] of [[post,c-post],[c+post,w.length-post]]){
        lights(w,a,b,base,top-.32,10*j+(a>c?5:0),2,steel);
      }
    }
    batch.floor(roof,hip,top+rise);
  }

  // Pier 33 steps up over a freight door. Pier 31 has three equal windows
  // above infilled pedestrian openings, all under a raking cornice.
  const bay=end.length/3, trim={stucco:concrete,reveal:shade,trim:sill};
  for(let i=0;i<3;i++){
    const center=(i+.5)*bay, large=pier33 && i===1, radius=large?3.22:1.81;
    const spring=large?5.56:4.75, rise=large?.77:.49, base=large?.06:2.35;
    const a=center-radius, b=center+radius;
    end.box(concrete,i*bay,a,.052,eave,-.42,0);
    end.box(concrete,b,(i+1)*bay,.052,eave,-.42,0);
    if(!large)end.box(concrete,a,b,.052,base,-.42,0);
    archedBay(batch,end,trim,center,radius,rise,spring,eave,.34,.12);
    end.panel(shade,a,b,base,spring+rise,-.36);
    if(large)end.panel(shutter,a+.07,b-.07,base,3.72,-.32);
    lights(end,a+.07,b-.07,large?3.8:base+.05,spring,5*i);
    for(let j=0;j<8;j++){
      const x0=(j/4-1)*.97,x1=((j+1)/4-1)*.97;
      glass.addPanel(end,[center+radius*x0,center+radius*x1],[spring,spring+rise],{
        columns:[j,j+1],rows:[3,4],depth:-.18,
        head:[x0,x1].map(x=>spring+rise*Math.sqrt(1-x*x)-.025),filter:[.66,.70,.67]});
    }
    if(!pier33)end.panel(sill,center-.63,center+.63,.055,2.18,.025);
    if(!large)end.box(sill,a-.15,b+.15,base-.15,base,-.12,.16);
  }
  for(const x of [0,bay,2*bay,end.length]){
    end.box(concrete,Math.max(0,x-.48),Math.min(end.length,x+.48),.07,eave-.56,-.14,.12);
  }
  const profile=[0,.32,.50,.68,1].map(t=>[end.length*t,eave+(1-Math.abs(t-.5)*2)*.76+(t===.5?.46:.13)]);
  for(let i=1;i<profile.length;i++){
    const [a,ha]=profile[i-1], [b,hb]=profile[i];
    batch.quad(concrete,end.point(a,eave-.55,.15),end.point(b,eave-.55,.15),end.point(b,hb,.15),end.point(a,ha,.15));
    for(const [d,h] of [[.20,.21],[.29,.11]]){
      batch.quad(sill,end.point(a,ha-h,d),end.point(b,hb-h,d),end.point(b,hb,d),end.point(a,ha,d));
    }
    batch.quad(cap,end.point(a,ha,.29),end.point(b,hb,.29),end.point(b,hb,-.28),end.point(a,ha,-.28));
  }

  // Asphalt aprons stop at the existing slip. The Pier 31 apron follows
  // the quay corner back to the end of the shed. Its estimated 5.7 m
  // width is half the difference between the 150 ft deck and the shed.
  function deck(strip){
    batch.floor(apron,strip,.059);
    const face=wall(strip[2],strip[1]);
    freightQuay(batch,face,finish);
    // Close both ends of the recessed under-deck face at the quay
    // and at the outshore corners, behind the concrete pile caps.
    for(const station of [0,face.length-.12]){
      face.box(shade,station,station+.12,-2.4,-.42,.03,2.43);
    }
  }
  if(pier33){
    const width=5.79, quaySouth=near[1];
    const outerSouth=at(south,south.length+width,width), outerNorth=at(north,-width,width);
    batch.floor(apron,[landSouth,quaySouth,quayCorner],.053);
    deck([quaySouth,quayCorner,outerSouth,tipSouth]);
    deck([tipSouth,outerSouth,outerNorth,tipNorth]);
    deck([tipNorth,outerNorth,at(north,north.length,width),quayNorth]);
  }else{
    const outer=at(north,0,5.7);
    const join=(quayCorner[0]-north.origin[0])*north.tx+(quayCorner[1]-north.origin[1])*north.tz;
    // Depressed track on the north apron, visible all the way along
    // the slip. Keep a solid loading edge against the shutter sills.
    const span=(a,b)=>[at(north,0,a),at(north,0,b),at(north,join,b),at(north,join,a)];
    batch.floor(apron,span(0,1.26),.055);
    batch.floor(shade,span(1.26,3.88),-.18);
    for(const d of [1.26,3.88]){
      north.panel(sill,0,join,-.19,.055,d);
      const rail=2.57+Math.sign(d-2.57)*.7175;
      north.box(cap,0,join,-.18,-.09,rail-.042,rail+.042);
    }
    deck([at(north,0,3.88),outer,quayCorner,at(north,join,3.88)]);
    batch.floor(apron,[at(north,join,0),quayCorner,landNorth],.051);
    batch.floor(apron,[tipSouth,tipNorth,landNorth,landSouth],.048);
    end.panel(shade,0,end.length,-2.4,.055);
    wall(outer,tipNorth).panel(shade,0,5.7,-.76,.055);
  }
}
