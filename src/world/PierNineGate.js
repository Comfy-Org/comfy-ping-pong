import * as THREE from 'three';
import { beam, turned } from './WaterfrontFixtures.js';

// Rivera's elevation and Tfinc's oblique view show a raised slatted door
// and flared guards at the arch feet. Retain the game's glazed closure at
// the back of the recess. Sections and small hardware are estimates.
const floor=.054, gate=-4.55;
const stiles=[-4.52,-2.33,-.97,0,.97,2.33,4.52];
const rails=[.26,2.46,3.89,5.16];
const casting={width:.16,halfLength:.37,center:-.20};
// Four stone lengths stop just short of the wheel guard and rear seal.
const baseStart=gate+.217,baseEnd=casting.center-casting.halfLength-.012;
const baseDepth=.078,baseTop=.42;
const baseProfile=[[floor,.062],[.089,.062],[.101,baseDepth],[.22,baseDepth],
  [.245,.066],[baseTop-.024,.066],[baseTop,.032]];
const firstClip=.84,clipPitch=1.18;
const railHeight=.987,anchorOffset=.335;
const guideBack=-.486,guideFront=-.083;
const guide=-.26, shutterBottom=5.30, hoodBack=guide-.49;
const ribPitch=(hoodBack-gate)/4, soffit=5.56;
const shoeHalfWidth=.074, strikeHalf=.14, thresholdHalf=.97+shoeHalfWidth;
const shoeFront=.211,dripFront=.166,thresholdFront=.246;
// The paired swing leaves fit inside the old stop. Only their lower
// openings narrow for the pull and hinge stiles. All dimensions in metres.
const pullEdge=.184,hingeEdge=.842,kickTop=.385,leafHead=2.32;

// The waterfront sits outside the dynamic shadow camera. One local mask
// shades the original paving and its joints without changing foot height.
function gateShade(batch,w,r,spring,rise){
  const width=512,height=256,reach=1.25;
  const pixels=new Uint8Array(width*height*2*4);
  const clipY=firstClip+.0415;
  for(let j=0;j<height;j++){
    const d=gate+(reach-gate)*(j+.5)/height;
    const sill=d-gate;
    const light=THREE.MathUtils.smoothstep(d,gate,reach);
    for(let i=0;i<width;i++){
      const x=(2*(i+.5)/width-1)*(r+.45);
      const edge=r-Math.abs(x);
      const jamb=Math.hypot(Math.max(0,edge),Math.max(0,d));
      // Follow the skirt's footprint, including the two clipped corners.
      const along=Math.abs(d-casting.center);
      const taper=THREE.MathUtils.smoothstep(along,.71*casting.halfLength,casting.halfLength);
      const foot=Math.hypot(Math.max(0,-edge,edge-casting.width*(1-.32*taper)),
        Math.max(0,along-casting.halfLength));
      let transmission=1-.66*(1-light)*(1-THREE.MathUtils.smoothstep(-edge,0,.4));
      transmission*=1-.6*Math.exp(-jamb*5.5);
      // Tight contact at the iron skirt, softer shade around its flare.
      transmission*=1-.67*Math.exp(-foot*48)-.29*Math.exp(-foot*6);
      const bed=Math.hypot(Math.max(0,edge-baseDepth,-edge),Math.max(0,baseStart-d,d-baseEnd));
      transmission*=1-.62*Math.exp(-bed*49)-.26*Math.exp(-bed*8);
      const toe=Math.hypot(edge-.069,along-anchorOffset);
      transmission*=1-.47*Math.exp(-toe*14);
      // Diffuse shade inside the raised shutter, feathered across the apron.
      transmission*=1-.32*THREE.MathUtils.smoothstep(edge,-.14,.1)*
        (1-THREE.MathUtils.smoothstep(d,guide-.86,guide+.58));
      if(sill<.95){
        const corner=Math.hypot(Math.max(0,edge-.14),Math.max(0,sill-.2));
        transmission*=1-.77*Math.exp(-corner*6);
        const leaf=Math.hypot(Math.max(0,Math.abs(x)-thresholdHalf),Math.max(0,sill-thresholdFront));
        transmission*=1-.73*Math.exp(-leaf*14);
      }
      if(sill<.65){
        // Let the shadow follow the step out from the fixed panes to
        // the two leaves. Keep the narrow contact separate from the penumbra.
        const under=Math.max(0,sill-dripFront);
        transmission*=1-.56*Math.exp(-under*42)-.34*Math.exp(-under*6);
        for(const x0 of stiles){
          const offset=Math.hypot(Math.max(0,Math.abs(x-x0)-(x0===0 ? strikeHalf : shoeHalfWidth)),Math.max(0,sill-shoeFront));
          transmission*=1-.74*Math.exp(-offset*25)-.24*Math.exp(-offset*6);
        }
      }
      pixels[4*(j*width+i)+3]=Math.round(255*(1-transmission));
    }
  }
  // The second half of the same mask wraps onto both jambs. Use local
  // depth and height so the shadow stays behind each clip and casting.
  const wallHeight=soffit+.035;
  for(let j=0;j<height;j++){
    const y=floor+(wallHeight-floor)*(j+.5)/height;
    const nearest=clipY+clipPitch*THREE.MathUtils.clamp(Math.round((y-clipY)/clipPitch),0,3);
    const head=THREE.MathUtils.smoothstep(y,3.9,shutterBottom);
    const fade=1-THREE.MathUtils.smoothstep(y,soffit,wallHeight);
    const spread=casting.halfLength-.20*THREE.MathUtils.smoothstep(y,.13,.44);
    for(let i=0;i<width;i++){
      const d=gate*(1-(i+.5)/width);
      const foot=Math.hypot(Math.max(0,y-.63),Math.max(0,Math.abs(d-casting.center)-spread));
      const post=Math.max(0,Math.abs(d-guide)-.075);
      const channel=Math.max(0,guideBack-d,d-guideFront);
      const plate=.56*Math.exp(-channel*18);
      const clip=Math.hypot(Math.max(0,Math.abs(d+.27)-.14),
        Math.max(0,Math.abs(y-nearest)-.042));
      const base=.64*Math.exp(-(y-floor)*8)+.38*Math.exp(-(d-gate)*6);
      const hardware=.76*Math.exp(-foot*13)+plate+.31*Math.exp(-post*21)+.47*Math.exp(-clip*22);
      const rib=hoodBack-ribPitch*Math.max(0,Math.round((hoodBack-d)/ribPitch));
      const web=Math.hypot(Math.max(0,Math.abs(d-rib)-.105),Math.max(0,shutterBottom-.33-y));
      const hood=head*(.51*Math.exp(-Math.max(0,d-guide-.08)*7)+.63*Math.exp(-web*9));
      // Meet the clear pavement edge at the atlas seam, even in smaller mip levels.
      pixels[4*((2*height-1-j)*width+i)+3]=Math.round(255*fade*Math.min(.9,base+hardware+hood));
    }
  }
  const map=new THREE.DataTexture(pixels,width,height*2);
  map.generateMipmaps=true;
  map.magFilter=THREE.LinearFilter;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.needsUpdate=true;
  const shade=new THREE.MeshBasicMaterial({map,side:THREE.DoubleSide,transparent:true,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  shade.forceSinglePass=true;
  batch.surfaceUVs ??= new Map();
  const uv=[],quad=(a,b,c,d,lo,hi,u0=0,u1=1)=>{
    uv.push(u0,lo,u0,hi,u1,hi,u0,lo,u1,hi,u1,lo);
    batch.quad(shade,a,b,c,d);
  };
  batch.surfaceUVs.set(shade,uv);
  const p=(x,d)=>w.point(x,floor+.006,d);
  quad(p(-r-.45,gate),p(-r-.45,reach),p(r+.45,reach),p(r+.45,gate),0,.5-.25/height);
  for(const side of [-1,1]){
    // Follow the first two facets of archedBay above the straight jamb.
    const v=y=>1-(y-floor)/(wallHeight-floor)*(.5-.25/height);
    const strip=(x,y,a,b)=>{
      const at=(u,h,d)=>w.point(side*u,h,d);
      quad(at(x,y,gate),at(a,b,gate),at(a,b,-.009),at(x,y,-.009),v(y),v(b));
    };
    strip(r-.021,floor,r-.021,spring);
    // Reuse the jamb mask on the projecting base, keeping the shadows
    // of the post and guard at the same depths as on the plaster.
    const face=([y,depth],d)=>w.point(side*(r-depth-.002),y+.001,d);
    for(let i=1;i<baseProfile.length;i++){
      const a=baseProfile[i-1],b=baseProfile[i];
      quad(face(a,baseStart),face(b,baseStart),face(b,baseEnd),face(a,baseEnd),
        v(a[0]),v(b[0]),1-baseStart/gate,1-baseEnd/gate);
    }
    const angle=Math.PI/24;
    let x=r-.021,y=spring;
    for(let i=1;i<=2;i++){
      const h=spring+rise*Math.sin(i*angle),end=Math.min(h,wallHeight);
      const next=THREE.MathUtils.lerp(x,r*Math.cos(i*angle)-.003,(end-y)/(h-y));
      strip(x,y,next,end);
      x=next;
      y=end;
    }
  }
}

// Return the low stone course into the recess. Clipped arrises frame
// each joint and the top slopes back into the lining below the track.
function jambBase(batch,w,side,r,stone,bed){
  const pitch=(baseEnd-baseStart)/4;
  const at=(d,y,x)=>w.point(side*(r-x),y,d);
  const back=side*r,front=side*(r-.054);
  w.box(bed,Math.min(back,front),Math.max(back,front),floor,baseTop-.024,baseStart,baseEnd);
  for(let i=0;i<4;i++){
    const a=baseStart+i*pitch+.003,b=a+pitch-.006;
    const course=(y,x)=>[at(a,y,0),at(a,y,x-.009),at(a+.009,y,x),
      at(b-.009,y,x),at(b,y,x-.009),at(b,y,0)];
    let row=course(...baseProfile[0]);
    for(let k=1;k<baseProfile.length;k++){
      const next=course(...baseProfile[k]);
      for(let j=1;j<row.length;j++)batch.quad(stone,row[j-1],row[j],next[j],next[j-1]);
      row=next;
    }
    batch.quad(stone,row[0],row[1],row[4],row[5]);
    batch.quad(stone,row[1],row[2],row[3],row[4]);
  }
}

// A low cast wheel guard with a flared skirt and radiused shoulders.
// The skirt sits inside the gate foot colliders in allowPierNine.
function guard(batch,w,side,r,iron,edge,slat){
  const {width,halfLength,center}=casting;
  const profile=[[floor,width,halfLength],[.096,width,halfLength],[.113,.154,.36],
    [.128,.144,.34],[.17,.143,.31],[.23,.14,.264],[.30,.135,.215],
    [.37,.129,.182],[.432,.124,.168],[.51,.124,.168],[.532,.139,.18],
    [.55,.139,.18],[.568,.112,.16],[.59,.092,.138]];
  const rings=profile.map(([y,x,d])=>{
    const at=(u,v)=>w.point(side*(r-u),y,center+v);
    return [at(0,-d),at(x*.68,-d),at(x*.9,-d*.91),at(x,-d*.71),
      at(x,d*.71),at(x*.9,d*.91),at(x*.68,d),at(0,d)];
  });
  for(let i=1;i<rings.length;i++){
    const a=rings[i-1],b=rings[i];
    for(let k=0;k<a.length-1;k++)
      batch.quad(i===2||i===10||i===12?edge:iron,a[k],a[k+1],b[k+1],b[k]);
  }
  const top=rings.at(-1);
  for(let i=1;i<top.length-1;i++)batch.triangle(iron,top[0],top[i],top[i+1]);
  // Two recessed anchors bed the skirt on the paving. The toe
  // tapers above the flat land, leaving the heads exposed on both ends.
  for(const sign of [-1,1]){
    const [x,,z]=w.point(side*(r-.069),0,center+sign*anchorOffset);
    turned(batch,iron,x,z,[[.095,.030],[.138,.030],[.144,.025],[.144,0]],12);
    turned(batch,edge,x,z,[[.144,.017],[.161,.017],[.165,.013],[.165,0]],6);
  }
  // Cast a raised spine down the sloping face of each wheel guard.
  // Follow the taper into the toe without widening the collision footprint.
  const rib=(row,offset,lift)=>{
    const [y,x,d]=profile[row];
    return w.point(side*(r-x-lift),y,center+d*offset);
  };
  const section=[[-.55,0],[-.43,.011],[.43,.011],[.55,0]];
  for(let row=3;row<=9;row++){
    for(let j=1;j<section.length;j++){
      const a=section[j-1],b=section[j];
      const at=(i,[offset,lift])=>rib(i,offset,i===2 || i===9 ? 0 : lift);
      batch.quad(j===2?slat:edge,at(row-1,a),at(row-1,b),at(row,b),at(row,a));
    }
  }
  // Seat a retaining pin across the flat neck, below the socket lip.
  const pin=(depth,radius,i)=>w.point(side*(r-depth),.469+radius*Math.sin(i*Math.PI/6),
    center+radius*Math.cos(i*Math.PI/6));
  for(let i=0;i<12;i++){
    batch.quad(iron,pin(.121,.034,i),pin(.121,.034,i+1),pin(.142,.034,i+1),pin(.142,.034,i));
    batch.quad(edge,pin(.142,.034,i),pin(.142,.034,i+1),pin(.145,.026,i+1),pin(.145,.026,i));
    batch.triangle(slat,pin(.145,.026,i),pin(.145,.026,i+1),pin(.151,0,0));
  }
  // The two webs straddle the anchor pad. Taper them back together
  // where the casting narrows below the socket.
  const rows=[[.12,.359,.302,.044],[.17,.318,.29,.044],
    [.235,.277,.24,.031],[.30,.235,.20,.013],[.438,.173,.15,.009]];
  for(const sign of [-1,1]){
    for(const hand of [-1,1]){
      const ring=([y,nose,root,gap])=>{
        const point=(x,d)=>w.point(side*(r-.069-hand*gap-x),y,center+sign*d);
        return [point(-.009,root),point(-.006,nose),point(.006,nose),point(.009,root)];
      };
      let prev=ring(rows[0]);
      for(let i=1;i<rows.length;i++){
        const next=ring(rows[i]);
        for(let j=0;j<3;j++)
          batch.quad(j===1 ? edge : iron,prev[j],prev[j+1],next[j+1],next[j]);
        prev=next;
      }
      batch.quad(slat,...prev);
    }
  }
}

// A shallow folded guard rail runs between each pair of uprights.
// Align it with the door push bars, leaving the hinge knuckles free.
// The clipped nose and the socket returns stay behind the post shoes.
function sidelightRail(batch,w,left,right,steel,iron,edge,slat){
  const at=(x,[h,d])=>w.point(x,railHeight+h,gate+d);
  const a=left+.042,b=right-.042;
  const profile=[[-.042,.092],[.042,.092],[.042,.136],[.033,.151],
    [-.024,.151],[-.042,.137],[-.042,.092]];
  const finishes=[steel,slat,edge,iron,slat,steel];
  for(let i=0;i<finishes.length;i++){
    const u=profile[i],v=profile[i+1];
    batch.quad(finishes[i],at(a,u),at(b,u),at(b,v),at(a,v));
  }
  for(const x of [a,b]){
    const sign=x===a ? 1 : -1;
    const socket=(mat,lo,hi,h,d,t)=>{
      const u=x+sign*lo,v=x+sign*hi;
      w.box(mat,Math.min(u,v),Math.max(u,v),railHeight-h,railHeight+h,gate+d,gate+t);
    };
    socket(steel,-.056,.025,.076,.094,.142);
    socket(slat,-.014,.052,.057,.119,.16);
    socket(iron,-.014,.052,.048,.16,.164);
  }
}

// Press shallow horizontal ribs into the scuff plates. Each rib dies
// into the flat margin before the flush fixings at either end.
function scuffPlate(batch,w,a,b,lo,hi,d,iron,edge,slat){
  const at=(x,y,z)=>w.point(x,y,gate+d+z);
  w.box(slat,a,b,lo,hi,gate+d-.004,gate+d);
  const count=Math.round((hi-lo)/.053);
  for(let i=0;i<count;i++){
    const y=lo+(i+.5)*(hi-lo)/count;
    const line=(h,z,inset)=>[at(a+inset,y+h,z),at(b-inset,y+h,z)];
    const bottom=line(-.011,0,.051),top=line(.011,0,.051);
    const lip=line(.004,.007,.063),toe=line(-.004,.007,.063);
    batch.quad(iron,...bottom,toe[1],toe[0]);
    batch.quad(slat,...toe,lip[1],lip[0]);
    batch.quad(edge,...lip,top[1],top[0]);
    for(const j of [0,1])batch.quad(iron,bottom[j],toe[j],lip[j],top[j]);
  }
  for(const x of [a+.025,b-.025])for(const y of [lo+.019,hi-.019]){
    const rim=i=>at(x+.007*Math.cos(i*Math.PI/3),y+.007*Math.sin(i*Math.PI/3),0);
    const head=at(x,y,.003);
    for(let i=0;i<6;i++)batch.triangle(edge,rim(i),rim(i+1),head);
  }
}

// The fixed sidelights drain over a folded sill between the post shoes.
// Keep the return under the drip edge open at paired weeps near each end.
function sillPan(batch,w,a,b,iron,edge,rubber,slat){
  scuffPlate(batch,w,a+.01,b-.01,.131,.225,.101,iron,edge,slat);
  const section=[[.112,.127],[.124,.127],[dripFront,.103],[dripFront,.092],[.146,.087]];
  const finish=[iron,slat,edge,iron];
  const at=(x,[d,y])=>w.point(x,y,gate+d);
  for(let i=1;i<section.length;i++){
    const lo=section[i-1],hi=section[i];
    batch.quad(finish[i-1],at(a,lo),at(b,lo),at(b,hi),at(a,hi));
  }
  w.box(rubber,a,b,floor,.121,gate+.09,gate+.144);
  let start=a;
  for(const x of [a+.094,a+.187,b-.239,b-.146]){
    w.box(iron,start,x,floor,.092,gate+.144,gate+.151);
    start=x+.052;
  }
  w.box(iron,start,b,floor,.092,gate+.144,gate+.151);
}

// Chamfer the projecting corners of the feet and taper the sockets
// into the narrower steel uprights above the bottom rail.
function postShoe(batch,w,x,iron,edge,slat){
  const half=shoeHalfWidth;
  const outline=(y,width,d,cut)=>{
    const p=(u,z)=>w.point(x+u,y,gate+z);
    return [p(-width,-.03),p(-width,d-cut),p(cut-width,d),
      p(width-cut,d),p(width,d-cut),p(width,-.03)];
  };
  const wrap=(mat,a,b)=>{
    for(let i=1;i<a.length;i++)batch.quad(mat,a[i-1],a[i],b[i],b[i-1]);
  };
  const base=outline(floor,half,shoeFront,.018),rim=outline(.091,half,shoeFront,.018);
  const top=outline(.096,half-.005,shoeFront-.005,.016);
  wrap(iron,base,rim);
  wrap(edge,rim,top);
  for(let i=2;i<top.length;i++)batch.triangle(slat,top[0],top[i-1],top[i]);
  const foot=outline(.096,.069,.154,.012),neck=outline(.224,.054,.128,.008);
  const collar=outline(.234,.059,.134,.011),cap=outline(.258,.059,.134,.011);
  wrap(iron,foot,neck);
  wrap(slat,neck,collar);
  wrap(iron,collar,cap);
  wrap(edge,cap,outline(.266,.044,.109,.005));
  for(const sign of [-1,1]){
    const [u,,v]=w.point(x+sign*(half-.03),0,gate+.18);
    turned(batch,iron,u,v,[[.096,.021],[.101,.021],[.103,0]],10);
    turned(batch,edge,u,v,[[.102,.014],[.115,.014],[.117,0]],6);
  }
}

// Keep the shader's pane boundaries on the actual bars. The narrow
// centre pair and the wide fixed lights catch the skyline differently.
function glazedBays(batch,w,glass,steel,iron,edge,rubber,slat){
  for(let i=1;i<stiles.length;i++){
    const left=stiles[i-1],right=stiles[i];
    const a=left+(left===0 ? .064 : .046),b=right-(right===0 ? .064 : .046);
    for(let j=1;j<rails.length;j++){
      const leaf=j===1 && (left===0 || right===0);
      const [paneLeft,paneRight]=!leaf ? [a,b] : left===0 ? [pullEdge,hingeEdge] : [-hingeEdge,-pullEdge];
      const lo=leaf ? kickTop : rails[j-1]+(j===1?0:.097),hi=leaf ? leafHead : rails[j];
      glass.addPanel(w,[paneLeft,paneRight],[lo,hi],{columns:[i-1,i],rows:[j-1,j],
        depth:gate,filter:leaf ? [.12,.15,.16] : [.066,.08,.092]});
      // Mitred glazing stops with a recessed rubber seal. The lower
      // bevel catches daylight from the pavement below the vault.
      const ring=(inset,d)=>[[paneLeft+inset,lo+inset],[paneRight-inset,lo+inset],
        [paneRight-inset,hi-inset],[paneLeft+inset,hi-inset]].map(([x,y])=>w.point(x,y,gate+d));
      const lip=ring(0,.075),slope=ring(.024,.032),seal=ring(.037,.007);
      for(let k=0;k<4;k++){
        const n=(k+1)%4;
        batch.quad(k===0?edge:iron,lip[k],lip[n],slope[n],slope[k]);
        batch.quad(rubber,slope[k],slope[n],seal[n],seal[k]);
      }
    }
    if(left!==0 && right!==0){
      sidelightRail(batch,w,left,right,steel,iron,edge,slat);
      sillPan(batch,w,left+shoeHalfWidth,right-shoeHalfWidth,iron,edge,rubber,slat);
    }
  }
  // The fluted sill spans both leaves in the setback behind the stop.
  // Run the bevel to the paving and tuck the rear edge under the shoes.
  const sill=(x,y,d)=>w.point(x,y,gate+d);
  const span=thresholdHalf;
  const section=[[.132,.066],[.16,.072],[.18,.072],[.186,.076],[.194,.072],
    [.203,.076],[.211,.072],[.22,.076],[.228,.072],[thresholdFront,floor]];
  for(let i=1;i<section.length;i++){
    const [d,y]=section[i-1],[e,h]=section[i];
    batch.quad(i===4 || i===6 || i===8 ? edge : iron,
      sill(-span,y,d),sill(span,y,d),sill(span,h,e),sill(-span,h,e));
    for(const x of [-span,span])batch.quad(iron,sill(x,floor,d),sill(x,y,d),sill(x,h,e),sill(x,floor,e));
  }
  for(const x of stiles)if(x!==0)postShoe(batch,w,x,iron,edge,slat);

  // A low strike clears both door sweeps. Sink the screw heads into
  // the plate so the centre leaf joint can pass over them.
  w.box(iron,-strikeHalf,strikeHalf,floor,.078,gate-.03,gate+shoeFront);
  w.box(slat,-strikeHalf+.006,strikeHalf-.006,.078,.081,gate+.06,gate+shoeFront-.005);
  w.box(rubber,-.028,.028,.081,.082,gate+.076,gate+.129);
  for(const sign of [-1,1]){
    const [x,,z]=sill(sign*.11,0,.177);
    turned(batch,edge,x,z,[[.081,.015],[.082,.012],[.082,0]],8);
  }
}

// A single bent tube seats in two collars on the edge of each meeting stile.
function returnPull(batch,w,side,steel,iron,edge){
  const radius=.043,x=side*.145;
  const plate=(mat,a,b,y,h,d,t)=>w.box(mat,...(side<0?[-b,-a]:[a,b]),y,h,gate+d,gate+t);
  // Seat the escutcheon on a dark gasket and turn the edges into the
  // face of the stile. The small collars stay below the handle profile.
  plate(steel,.041,.197,.91,1.47,.115,.121);
  plate(steel,.05,.195,.92,1.46,.121,.128);
  plate(iron,.066,.189,.928,1.452,.128,.134);
  plate(edge,.066,.189,1.447,1.452,.134,.137);
  for(const y of [.958,1.421]){
    const center=w.point(side*.086,y,gate+.139);
    const tip=i=>w.point(side*.086+.010*Math.cos(i*Math.PI/4),
      y+.010*Math.sin(i*Math.PI/4),gate+.134);
    for(let i=0;i<8;i++)batch.triangle(edge,tip(i),tip(i+1),center);
  }
  let previous;
  const ring=(y,d,angle,rod=.017)=>{
    const next=[];
    for(let j=0;j<12;j++){
      const a=j*Math.PI/6;
      next.push(w.point(x+rod*Math.cos(a),y-rod*Math.sin(a)*Math.cos(angle),
        gate+d+rod*Math.sin(a)*Math.sin(angle)));
    }
    if(previous)for(let j=0;j<12;j++){
      const k=(j+1)%12;
      batch.quad(j===0 || j===5 ? steel : edge,previous[j],previous[k],next[k],next[j]);
    }
    previous=next;
  };
  ring(1,.133,0,.036);
  ring(1,.143,0,.036);
  ring(1,.148,0,.026);
  ring(1,.148,0);
  for(let i=0;i<=12;i++){
    const a=i*Math.PI/12;
    if(i===6)ring(1+radius,.201,a);
    const y=i<6 ? 1+radius : 1.38-radius;
    ring(y-radius*Math.cos(a),.158+radius*Math.sin(a),a);
  }
  ring(1.38,.148,Math.PI);
  ring(1.38,.148,Math.PI,.026);
  ring(1.38,.143,Math.PI,.036);
  ring(1.38,.133,Math.PI,.036);
}

// A deeper frame supports the hinge plates and pull collars. Nothing
// projects farther onto the walk than the existing handles and threshold.
function swingLeaf(batch,w,side,bar,steel,iron,edge,rubber,slat){
  const point=(x,y,d)=>w.point(side*x,y,gate+d);
  bar(rubber,.912,.929,.09,2.46,0,.09);
  bar(iron,.009,pullEdge,.09,2.45,0,.115);
  bar(steel,hingeEdge,.912,.09,2.45,0,.115);
  bar(slat,.011,.024,.105,2.445,.115,.12);
  bar(rubber,.024,.036,.105,2.445,.115,.118);
  bar(iron,pullEdge,hingeEdge,.09,kickTop,0,.115);
  bar(iron,pullEdge,hingeEdge,leafHead,2.45,0,.115);
  bar(iron,pullEdge,hingeEdge,railHeight-.047,railHeight+.048,0,.105);
  bar(edge,pullEdge,hingeEdge,railHeight+.041,railHeight+.052,.105,.114);
  for(const x of [pullEdge-.015,hingeEdge]){
    bar(slat,x,x+.015,kickTop,leafHead,.115,.12);
  }
  bar(rubber,.012,.898,.083,.103,.096,.131);
  bar(slat,.018,.893,.098,.11,.115,.14);
  // Recess the brushed kick plate between the rolled upper and lower lips.
  bar(steel,.026,.898,.112,.359,.115,.127);
  const [a,b]=side<0 ? [-.882,-.042] : [.042,.882];
  scuffPlate(batch,w,a,b,.127,.344,.131,iron,edge,slat);
  bar(edge,.026,.898,.351,.36,.127,.139);
  bar(edge,.026,.898,.113,.12,.127,.135);

  for(const y of [.39,1.17,2.15]){
    bar(iron,.856,.932,y,y+.104,.115,.145);
    bar(slat,.935,1.009,y,y+.104,.112,.142);
    const [x,,z]=point(.934,0,.143);
    turned(batch,steel,x,z,[[y-.01,.014],[y+.111,.014]],8);
    for(const h of [y,y+.037,y+.074]){
      turned(batch,edge,x,z,[[h,.015],[h+.003,.021],[h+.029,.021],[h+.032,.015]],8);
    }
  }
  // A shallow closer on each leaf folds back against the transom.
  bar(steel,.443,.794,2.338,2.437,.115,.176);
  bar(slat,.45,.787,2.345,2.424,.176,.181);
  bar(edge,.45,.787,2.424,2.432,.174,.183);
  bar(steel,.244,.341,2.472,2.535,.081,.143);
  const pivot=point(.652,2.46,.156),elbow=point(.456,2.46,.202);
  beam(batch,iron,pivot,elbow,.023);
  beam(batch,slat,elbow,point(.293,2.49,.137),.023);
  for(const [x,,z] of [pivot,elbow]){
    turned(batch,edge,x,z,[[2.434,.016],[2.473,.016],[2.477,0]],8);
  }
}

// Cross-section of a hex fastener seated on a washer, facing into the arch.
function guideBolt(batch,w,side,r,y,d,iron,edge){
  const ring=(depth,size)=>Array.from({length:6},(_,j)=>{
    const a=j*Math.PI/3;
    return w.point(side*(r-depth),y+size*Math.cos(a),d+size*Math.sin(a));
  });
  const base=ring(.09,.024),washer=ring(.094,.024),head=ring(.094,.016),cap=ring(.106,.014);
  for(let j=0;j<6;j++){
    const k=(j+1)%6;
    batch.quad(edge,base[j],washer[j],washer[k],base[k]);
    batch.quad(iron,washer[j],head[j],head[k],washer[k]);
    batch.quad(edge,head[j],cap[j],cap[k],head[k]);
    batch.triangle(iron,cap[j],cap[k],w.point(side*(r-.106),y,d));
  }
}

// The door rolls up just inside the arch, in the same plane as the
// guides. The recessed glass is a separate closure at the back of the bay.
function raisedShutter(batch,w,r,spring,rise,steel,iron,edge,rubber,slat){
  // Extend the folded edges slightly into the faceted vault lining.
  const spanAt=y=>r*Math.sqrt(Math.max(0,1-((y-spring)/rise)**2))+.012;
  const fold=(mat,y,d,h,t)=>{
    const a=spanAt(y),b=spanAt(h);
    batch.quad(mat,w.point(-a,y,guide+d),w.point(a,y,guide+d),
      w.point(b,h,guide+t),w.point(-b,h,guide+t));
  };
  const crown=spring+rise,back=hoodBack-guide;
  // Inset upper courses, with a rolled lip and a dark seam between slats.
  for(let y=6.48;y<crown;y+=.092){
    const h=Math.min(y+.092,crown);
    fold(steel,y,-.18,h,-.18);
    if(h-y<.08)break;
    fold(steel,y,-.12,y+.022,-.111);
    fold(iron,y+.022,-.111,y+.08,-.12);
  }
  // A curved stop closes the cut ends of the slats against the plaster.
  const stop=(t,inset)=>w.point((r-inset)*Math.cos(t),spring+(rise-inset)*Math.sin(t),guide-.094);
  for(let i=3;i<21;i++){
    const a=i*Math.PI/24,b=(i+1)*Math.PI/24;
    batch.quad(steel,stop(a,-.01),stop(b,-.01),stop(b,.083),stop(a,.083));
  }
  // A boxed roll with a projecting cap and recessed bottom channel.
  fold(steel,shutterBottom,-.10,6.48,-.10);
  fold(steel,shutterBottom+.008,back,6.48,back);
  fold(iron,6.48,back,6.48,.13);
  fold(rubber,shutterBottom+.008,back,shutterBottom+.008,-.10);
  for(let i=0;i<7;i++){
    const y=5.5+i*.088;
    fold(iron,y,.026,y+.065,.01);
    fold(slat,y+.065,.01,y+.08,.027);
  }
  const section=[[6.48,.13],[6.45,.15],[6.42,.15],[6.41,.10],
    [6.16,.10],[6.12,.06],[6.12,-.10]];
  for(let i=1;i<section.length;i++){
    fold(i===2?edge:slat,...section[i-1],...section[i]);
  }
  const bottom=shutterBottom;
  w.box(steel,-.13,.13,6.37,6.49,guide+.10,guide+.17);
  // Double hems catch light from below. The rubber blade sits between them.
  const span=spanAt(5.42);
  w.box(iron,-span,span,bottom,5.49,guide-.13,guide+.059);
  w.box(edge,-span,span,5.47,5.49,guide+.059,guide+.071);
  w.box(rubber,-span,span,bottom-.056,bottom,guide-.051,guide+.007);
  for(const d of [-.13,.022]){
    w.box(slat,-span,span,bottom-.028,bottom,guide+d,guide+d+.037);
  }
  // Carry the dark soffit back to the transom. Repeated flanged ribs
  // remain visible behind the bottom rail from the public walk.
  w.box(iron,-r,r,soffit,soffit+.05,gate,hoodBack);
  for(let i=0;i<5;i++){
    const d=hoodBack-i*ribPitch;
    w.box(steel,-r,r,bottom+.04,soffit,d-.032,d+.032);
    w.box(iron,-r,r,bottom,bottom+.04,d-.086,d+.086);
    // At the last rib the rear door head takes the load. The four
    // exposed ribs land on triangular brackets at the jambs.
    if(i===4)continue;
    for(const side of [-1,1]){
      const x=side*r;
      w.box(steel,Math.min(x,x-side*.099),Math.max(x,x-side*.099),bottom-.36,bottom,d-.123,d+.123);
      const cheek=z=>[w.point(x-side*.093,bottom,z),
        w.point(x-side*.39,bottom,z),w.point(x-side*.093,bottom-.30,z)];
      const near=cheek(d+.026),far=cheek(d-.026);
      batch.triangle(iron,...near);
      batch.triangle(iron,...far);
      batch.quad(slat,near[1],near[2],far[2],far[1]);
      guideBolt(batch,w,side,r,bottom-.28,d+.079,steel,edge);
      guideBolt(batch,w,side,r,bottom-.28,d-.079,steel,edge);
    }
  }
}

// The curved head shades the upper slats and the entire rear frame.
// Project one mask in facade coordinates, with a brighter strip where
// the boxed roll projects into the light in the street photograph.
function barrelShade(w,r,spring,rise){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=256;
  const ctx=canvas.getContext('2d');
  const top=spring+rise;
  const shade=ctx.createRadialGradient(128,256*(1-spring/top),12,128,256*(1-spring/top),130);
  shade.addColorStop(0,'#b6bacc');
  shade.addColorStop(.75,'#797d94');
  shade.addColorStop(1,'#454964');
  ctx.fillStyle=shade;ctx.fillRect(0,0,256,256);
  const bounce=ctx.createLinearGradient(0,256*(1-shutterBottom/top),0,256);
  bounce.addColorStop(0,'rgba(255,255,255,0)');
  bounce.addColorStop(1,'rgba(255,255,255,.42)');
  ctx.fillStyle=bounce;ctx.fillRect(0,0,256,256);
  ctx.fillStyle='rgba(255,255,255,.48)';
  ctx.fillRect(0,256*(1-6.48/top),256,256*.36/top);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.repeat.set(1/(2*r),1/top);
  map.offset.x=.5-(w.origin[0]*w.tx+w.origin[1]*w.tz)/(2*r);
  return map;
}

export function buildPierNineGate(batch,w,solid,glass,r,spring,rise){
  const steel=solid('#20272a',.52),iron=solid('#333a3d',.56);
  const edge=solid('#a4afaf',.38),rubber=solid('#171b1e',.86);
  const slat=solid('#596168',.58);
  const stone=solid('#88857f',.86);
  const shade=barrelShade(w,r,spring,rise);
  for(const mat of [steel,iron,edge,slat]){
    mat.map=shade;
    mat.userData={wallTiling:true,wallBasis:[w.tx,w.tz]};
  }
  gateShade(batch,w,r,spring,rise);
  raisedShutter(batch,w,r,spring,rise,steel,iron,edge,rubber,slat);
  w.panel(steel,-r,r,5.16,5.61,gate-.02);

  // Set the glass back from the frame and keep the centre seam closed.
  w.panel(rubber,-r,r,floor,5.18,gate-.04);
  glazedBays(batch,w,glass,steel,iron,edge,rubber,slat);
  for(const x of stiles){
    if(!x)continue;
    w.box(steel,x-.046,x+.046,floor,5.24,gate-.025,gate+.096);
    w.box(iron,x-.025,x+.025,.17,5.21,gate+.096,gate+.112);
  }
  for(const y of rails.slice(1)){
    w.box(steel,-r,r,y,y+.097,gate-.036,gate+.081);
    w.box(iron,-r,r,y+.076,y+.097,gate+.081,gate+.102);
  }
  for(const side of [-1,1]){
    const span=(a,b)=>side===1?[a,b]:[-b,-a];
    const bar=(mat,a,b,y,h,back,front)=>w.box(mat,...span(a,b),y,h,gate+back,gate+front);
    guard(batch,w,side,r,iron,edge,slat);
    jambBase(batch,w,side,r,stone,steel);
    bar(iron,4.53,r,floor,5.32,0,.17);
    bar(edge,4.52,4.55,.15,5.26,.17,.19);
    // Turn the seal back against the shaded lining at each jamb.
    bar(rubber,4.604,r,floor,4.8,.17,.207);
    bar(steel,4.55,4.61,floor,.29,.17,.19);
    // Continuous rear rail under the fixed glass. Keep a narrow dark
    // expansion joint between each leaf and the outer post.
    bar(steel,.924,4.53,.09,.25,0,.097);
    bar(iron,.924,4.53,.23,.26,.097,.115);
    swingLeaf(batch,w,side,bar,steel,iron,edge,rubber,slat);
    returnPull(batch,w,side,steel,iron,edge);
    // The outside flanges run down the jamb to the cast socket. The
    // narrow return behind the track leaves a shadow gap between them.
    w.box(steel,...span(r-.031,r),.58,5.30,guideBack,guideFront);
    for(const d of [guideBack,guideFront-.024]){
      w.box(iron,...span(r-.048,r-.03),.58,5.23,d,d+.024);
      w.box(edge,...span(r-.052,r-.048),.59,5.23,d+.017,d+.024);
    }
    // Taper the socket back to the narrower neck of the guard.
    const foot=w.point(side*(r-.086),.535,-.365);
    const lip=w.point(side*(r-.086),.615,guideBack);
    batch.quad(iron,foot,lip,w.point(side*(r-.015),.615,guideBack),w.point(side*(r-.015),.535,-.365));
    batch.triangle(steel,foot,lip,w.point(side*(r-.086),.615,-.365));
    w.box(iron,...span(r-.103,r),.54,.619,-.365,-.058);
    w.box(edge,...span(r-.11,r-.02),.614,.627,guideBack,-.054);
    // A slim shutter guide follows each jamb down to the flared casting.
    w.box(steel,...span(r-.055,r),.55,shutterBottom,guide-.07,guide+.07);
    for(const d of [guide-.07,guide+.04]){
      w.box(iron,...span(r-.084,r-.054),.55,shutterBottom,d,d+.04);
      w.box(edge,...span(r-.085,r-.079),.55,shutterBottom,d+.035,d+.042);
    }
    // Flared sockets receive both ends of the bottom rail.
    w.box(steel,...span(r-.12,r),5.10,5.48,guide-.19,guide+.09);
    w.box(iron,...span(r-.14,r),5.10,5.16,guide-.21,guide+.10);
    w.box(edge,...span(r-.14,r),5.15,5.16,guide+.10,guide+.11);
    for(let i=0;i<4;i++){
      const y=firstClip+i*clipPitch;
      for(const d of [-.37,-.165]){
        w.box(steel,...span(r-.04,r),y-.035,y+.118,d-.045,d+.045);
        guideBolt(batch,w,side,r,y+.037,d,iron,edge);
      }
      w.box(iron,...span(r-.09,r),y,y+.074,-.41,-.13);
      w.box(edge,...span(r-.089,r-.03),y+.074,y+.083,-.41,-.13);
    }
  }
  w.box(steel,-.064,.064,2.46,5.23,gate,gate+.12);
}
