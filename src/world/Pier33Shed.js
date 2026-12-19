import * as THREE from 'three';
import { archedBay } from './PierOne.js';

// Port historic district survey, section 7, pp. 101–102, and the NPS landing
// photograph. The eight monitors and three end bays are documented. Heights,
// individual bay spacing and shutter setbacks are estimates in metres.
export function buildPier33Shed(batch,wall,solid,glass,ring,quayCorner) {
  const [landSouth,quaySouth,tipSouth,tipNorth,quayNorth,landNorth]=ring;
  const south=wall(landSouth,tipSouth), north=wall(tipNorth,quayNorth);
  const end=wall(tipSouth,tipNorth), eave=8.3;
  const mid=(a,b)=>a.map((n,i)=>(n+b[i])/2);
  const mix=(a,b,t)=>a.map((n,i)=>n+(b[i]-n)*t);
  const at=(w,x,d)=>{const [u,,v]=w.point(x,0,d);return [u,v]};
  const raised=([x,z],h)=>[x,h,z];
  const concrete=solid('#c6bca5'), sill=solid('#bbb29e'), shade=solid('#605e54');
  const grain=new THREE.TextureLoader().load(new URL('./textures/pier-29-cast-concrete.webp',import.meta.url).href);
  grain.wrapS=grain.wrapT=THREE.RepeatWrapping;
  grain.repeat.set(1/8,1/5);grain.colorSpace=THREE.SRGBColorSpace;
  concrete.map=concrete.emissiveMap=grain;concrete.userData.wallTiling=true;
  concrete.emissive.set('#aaa38f');concrete.emissiveIntensity=.42;
  const shutter=solid('#808077'), sash=solid('#504f46'), cap=solid('#b9b8aa');
  shutter.emissive.set('#807c70');shutter.emissiveIntensity=.27;
  const roof=solid('#a5a59b'), apron=solid('#827e72'), edge=solid('#575852');

  function lights(w,left,right,lo,hi,column){
    glass.addPanel(w,[left,right],[lo,hi],{columns:[column,column+5],rows:[0,3],
      depth:-.16,filter:[.66,.70,.67]});
    for(let i=0;i<=5;i++){
      const x=left+(right-left)*i/5;
      w.panel(sash,x-.023,x+.023,lo,hi,-.12);
    }
    for(let j=0;j<=3;j++){
      const y=lo+(hi-lo)*j/3;
      w.panel(sash,left,right,y-.025,y+.025,-.12);
    }
  }
  function side(w){
    const bays=Math.round(w.length/9.45), pitch=w.length/bays, head=5.1, low=5.76, high=7.51;
    w.box(concrete,0,w.length,head,low,-.26,0);
    w.box(concrete,0,w.length,high,eave,-.26,0);
    w.box(sill,0,w.length,low-.12,low,-.25,.12);
    w.box(sill,0,w.length,eave-.18,eave-.085,-.25,.15);
    w.box(cap,0,w.length,eave-.085,eave+.055,-.26,.25);
    for(let i=0;i<bays;i++){
      const a=i*pitch,b=a+pitch,center=(a+b)/2;
      const halfDoor=(i%4===1?1.66:2.23), left=center-halfDoor,right=center+halfDoor;
      for(const [start,stop] of [[a,left],[right,b]]){
        w.box(concrete,start,stop,.052,head,-.33,0);
        w.box(sill,start,stop,.067,.48,-.10,.10);
      }
      w.panel(shutter,left,right,.054,head,-.29);
      for(let y=.24;y<head;y+=.20)w.panel(shade,left,right,y,y+.018,-.283);
      w.box(shade,left,right,head-.17,head,-.30,-.025);
      for(const [x,dx] of [[left,.30],[right,-.30]]){
        batch.triangle(concrete,w.point(x,head,0),w.point(x,head-.31,0),w.point(x+dx,head,0));
        batch.quad(shade,w.point(x,head-.31,0),w.point(x+dx,head,0),
          w.point(x+dx,head,-.29),w.point(x,head-.31,-.29));
      }
      for(const x of [left,right])w.box(sash,x-.042,x+.042,.054,head,-.29,-.11);
      const width=pitch*.245, margin=(pitch-width*2-.48)/2;
      for(const [start,stop] of [[a,a+margin],[center-.24,center+.24],[b-margin,b]])
        w.box(concrete,start,stop,low,high,-.26,0);
      lights(w,a+margin,center-.24,low,high,10*i);
      lights(w,center+.24,b-margin,low,high,10*i+5);
    }
  }
  side(south);side(north);
  const heel=wall(quayNorth,landNorth);
  heel.box(concrete,0,heel.length,.052,eave,-.15,0);
  const back=wall(landNorth,landSouth);
  back.box(concrete,0,back.length,.052,eave,-.15,0);

  // A very shallow ridge drains both halves of the timber roof. Keep the
  // jog on the north edge where the shed joins the older bulkhead building.
  const near=[landSouth,quaySouth,tipSouth], far=[landNorth,quayNorth,tipNorth];
  const ridge=near.map((p,i)=>mid(p,far[i])), crown=eave+.76;
  for(let i=0;i<2;i++){
    for(const rim of [near,far])batch.quad(roof,raised(rim[i],eave),raised(rim[i+1],eave),
      raised(ridge[i+1],crown),raised(ridge[i],crown));
  }
  for(const i of [0,2])batch.triangle(concrete,raised(near[i],eave),raised(ridge[i],crown),raised(far[i],eave));

  const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const first=length(ridge[0],ridge[1]), last=length(ridge[1],ridge[2]);
  for(let i=0;i<8;i++){
    const station=(i+.5)*(first+last)/8;
    const p=station<first ? mix(ridge[0],ridge[1],station/first)
      : mix(ridge[1],ridge[2],(station-first)/last);
    const axis=wall(p,[p[0]+south.tx,p[1]+south.tz]);
    const half=4.65, top=crown+1.26;
    const corners=[[-half,half],[half,half],[half,-half],[-half,-half]].map(([x,d])=>at(axis,x,d));
    for(let j=0;j<4;j++){
      const w=wall(corners[j],corners[(j+1)%4]);
      w.box(shade,0,w.length,crown-.32,crown+.22,-.12,0);
      lights(w,.12,w.length-.12,crown+.22,top-.1,5*j);
      for(const x of [.09,w.length/2,w.length-.09])w.box(cap,x-.09,x+.09,crown+.18,top,-.19,.015);
      w.box(cap,-.12,w.length+.12,top-.13,top,-.18,.12);
    }
    batch.floor(roof,corners,top);
  }

  // The water end steps up over the central freight door. Each of the three
  // recesses has a segmental head under the blank frieze and raking cornice.
  const bay=end.length/3, trim={stucco:concrete,reveal:shade,trim:sill};
  for(let i=0;i<3;i++){
    const center=(i+.5)*bay, large=i===1, radius=large?3.22:1.81;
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

  // Asphalt apron on the existing pier. Align its south edge to the mapped
  // landing seawall; the Port reports a typical apron width of nineteen feet.
  const width=5.79;
  const outerSouth=at(south,south.length+width,width), outerNorth=at(north,-width,width);
  batch.floor(apron,[landSouth,quaySouth,quayCorner],.053);
  for(const strip of [[quaySouth,quayCorner,outerSouth,tipSouth],
    [tipSouth,outerSouth,outerNorth,tipNorth],[tipNorth,outerNorth,at(north,north.length,width),quayNorth]]){
    batch.floor(apron,strip,.053);
    const face=wall(strip[1],strip[2]);
    face.box(edge,0,face.length,-.78,.053,-.18,.02);
    for(let u=2;u<face.length;u+=5.6)face.box(edge,u-.32,u+.32,-2.28,-.78,-.80,-.08);
  }
}
