// NorthPark at Broadway. Simplified OSM 941869555, retaining the chamfer
// and the two steps along the Embarcadero. JLL's campus aerial and the
// First Office Hub street elevation guide the upper wings. Storey heights,
// terrace depths and arch spacing are estimates. This is an exterior only.
import { turned } from './WaterfrontFixtures.js';
import * as THREE from 'three';
import { contactPatches } from './CycleGeometry.js';
import { pierPoint as xy, pierCoordinates, reflectionBox } from './PierOne.js';
import { CurtainWallGlazing } from './CurtainWallGlazing.js';

const podium=[[-239.03,-79.81],[-271.77,-62.92],[-272.76,-64.81],[-295.03,-53.32],[-296.64,-56.34],
  [-312.35,-48.19],[-316.99,-50.1],[-351.48,-116.82],[-277.93,-155]];

// Bake the broad arcade shadow into the existing paving UVs (x, -z).
// It follows the sloping pavement without a second deck or extra walk faces.
export function arcadePaving(concrete){
  const ring=podium.map(xy);
  const [ox,oz]=xy([0,0]),[tx,tz]=xy([-.52,-.18]);
  const sx=tx-ox,sz=tz-oz;
  const x0=Math.min(...ring.map(p=>p[0]))-6;
  const z0=Math.min(...ring.map(p=>p[1]))-6;
  const size=128,scale=4;
  const tile=document.createElement('canvas');
  tile.width=tile.height=size*scale;
  const ctx=tile.getContext('2d');
  ctx.fillStyle='#fff';
  ctx.fillRect(0,0,tile.width,tile.height);
  ctx.scale(scale,scale);
  ctx.translate(-x0,-z0);
  for(let i=0;i<7;i++){
    const [x,z]=ring[i],[u,v]=ring[i+1];
    const angle=Math.atan2(v-z,u-x),length=Math.hypot(u-x,v-z);
    ctx.save();
    ctx.translate(x,z);
    ctx.rotate(angle);
    // Project the overhanging terrace onto the sloping sidewalk.
    // Use the sun direction of the waterfront facade across the tracks.
    const dx=7.9*(sx*Math.cos(angle)+sz*Math.sin(angle));
    const dz=7.9*(sz*Math.cos(angle)-sx*Math.sin(angle));
    ctx.globalCompositeOperation='darken';
    if(dz>0){
      ctx.fillStyle='#8c8c8c';
      ctx.beginPath();
      ctx.moveTo(0,0);ctx.lineTo(length,0);
      ctx.lineTo(length+dx,dz);ctx.lineTo(dx,dz);
      ctx.fill();
    }
    const shadow=ctx.createLinearGradient(0,-2.6,0,2.8);
    for(const [t,tone] of [[0,'#242424'],[.42,'#636363'],[.6,'#bebebe'],[1,'#fff']])
      shadow.addColorStop(t,tone);
    ctx.fillStyle=shadow;
    ctx.fillRect(0,-2.6,length,5.4);
    const bays=Math.max(1,Math.round(length/6.3));
    for(let j=0;j<=bays;j++){
      const station=length*j/bays;
      const foot=ctx.createRadialGradient(station,-.24,.31,station,-.24,1.42);
      foot.addColorStop(0,'#181818');
      foot.addColorStop(1,'#fff');
      ctx.fillStyle=foot;
      ctx.fillRect(station-1.5,-1.75,3,3);
    }
    ctx.restore();
  }
  const paving=concrete.clone();
  const map=new THREE.CanvasTexture(tile);
  map.repeat.set(1/size,1/size);
  map.offset.set(-x0/size,1+z0/size);
  paving.aoMap=map;
  // Like the Steuart canopy, the arcade also blocks direct sunlight.
  paving.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>',
      '#include <aomap_fragment>\nreflectedLight.directDiffuse *= ambientOcclusion;');
  };
  return paving;
}

export function broadwayBrick(solid,axis){
  const tile=document.createElement('canvas');
  tile.width=512;tile.height=256;
  const ctx=tile.getContext('2d');
  ctx.fillStyle='#aa8574';ctx.fillRect(0,0,512,256);
  for(let row=0;row<16;row++){
    for(let col=-1;col<12;col++){
      const x=(col+.5*(row%2))*512/12,y=row*16;
      const tone=Math.round(12*Math.sin((col+12)%12*23.51+row*34.42));
      ctx.fillStyle=`rgb(${156+tone},${80+tone},${55+tone})`;
      ctx.fillRect(x+.7,y+.8,41.3,14.6);
      ctx.fillStyle='rgba(70,33,24,.3)';ctx.fillRect(x+.7,y+14,41.3,1.4);
    }
  }
  const map=new THREE.CanvasTexture(tile);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.repeat.set(1/2.52,1/1.216);
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=4;
  const brick=solid('#ffffff');
  brick.map=brick.emissiveMap=map;
  brick.emissive.set('#777d8a');
  brick.userData={wallTiling:true,wallBasis:[axis.tx-axis.tz,axis.tz+axis.tx]};
  return brick;
}

export function buildBroadwayCorner(batch,wall,solid,parent,opposite,gradeAt){
  const ring=podium.map(xy);
  const sides=ring.map((p,i)=>wall(p,ring[(i+1)%ring.length]));
  const brick=broadwayBrick(solid,sides[0]);
  // Keep the arcade's warm brick separate from the Davis skyline.
  brick.color.set('#e1e0e6');
  brick.emissive.set('#626272');
  const blue=solid('#2b4556',.45),frame=solid('#242326'),lintel=solid('#c4b49d'),roof=solid('#776b62');
  const reveal=brick.clone();
  reveal.color.set('#7e7265');
  reveal.emissive.set('#332c29');
  const metal=solid('#848a92',.64),soffit=solid('#64554a');
  const shadow=brick.clone();
  shadow.color.set('#a9a1a0');
  shadow.emissive.set('#473b33');
  const glass=new CurtainWallGlazing([reflectionBox(opposite,10.8)],{waterLevel:-2.2});

  function lights(w,a,b,y,h,d,n,tint,blind,glow=0){
    // The view down Pier 7 spans over 300 m. Leave an actual opening
    // behind the glass so its frame cannot bleed through at that range.
    w.panel(frame,a,b,y,y+.08,d);
    w.panel(frame,a,b,h-.08,h,d);
    w.panel(frame,a,a+.07,y+.08,h-.08,d);
    w.panel(frame,b-.07,b,y+.08,h-.08,d);
    glass.addPanel(w,[a+.07,b-.07],[y+.08,h-.08],{
      depth:d,columns:[0,n],rows:[0,1],filter:tint,
      // Vary the blind by bay in world space, including the small
      // oriel faces whose local coordinates all start at zero.
      blindDrop:blind ?? (y>8 && Math.sin(w.origin[0]+a*17+y*37)>.45 ? .92 : -1),
      interiorGlow:glow,
    });
    for(let i=1;i<n;i++){
      const x=a+(b-a)*i/n;
      w.box(frame,x-.035,x+.035,y,h,d-.025,d+.065);
    }
  }

  // Leave deep openings for the projecting gable windows and stair light.
  // The returns still need solid cheeks when seen from along the street.
  function piercedWall(w,a,b,lo,hi,back,front,l,r,rows){
    w.box(brick,a,l,lo,hi,back,front);
    w.box(brick,r,b,lo,hi,back,front);
    for(const [sill,head] of rows){
      w.box(brick,l,r,lo,sill,back,front);
      lo=head;
    }
    w.box(brick,l,r,lo,hi,back,front);
  }

  // Extrude a segmental arch and its soffit above recessed glass.
  function arch(w,a,b,spring,rise,top,d,depth,open=false,masonry=brick){
    const point=(i,z)=>{
      const t=i/10,x=2*t-1;
      return w.point(a+t*(b-a),spring+rise*Math.sqrt(Math.max(0,1-x*x)),z);
    };
    for(let i=0;i<10;i++){
      const p=point(i,d),q=point(i+1,d);
      batch.quad(masonry,p,q,[q[0],top,q[2]],[p[0],top,p[2]]);
      const r=point(i,d-depth),s=point(i+1,d-depth);
      batch.quad(reveal,p,r,s,q);
      if(open)batch.quad(masonry,s,r,[r[0],top,r[2]],[s[0],top,s[2]]);
    }
  }

  // Each arcade bay has two lights under a single segmental head.
  // A central brick pier interrupts the arch where it reaches its apex.
  function arcade(w,count,masonry){
    const span=w.length/count;
    w.box(lintel,0,w.length,3.84,4,-2.53,.09);
    for(const x of [0,w.length-.12])w.box(reveal,x,x+.12,-.12,3.7,-2.55,-.86);
    w.box(masonry,0,w.length,4,4.78,-.71,0);
    w.box(lintel,0,w.length,7.78,7.91,-.74,.09);
    for(let i=0;i<count;i++){
      const a=i*span,b=a+span,mid=(a+b)/2;
      const l=a+.45,r=b-.45;
      // Freestanding piers carry the brick spandrel. Keep the passage
      // between them in shadow, with the shopfronts behind the piers.
      w.box(masonry,a,l,-.12,3.84,-.88,0);
      w.box(masonry,r,b,-.12,3.84,-.88,0);
      w.box(soffit,a,b,3.7,3.84,-2.55,-.03);
      // The arcade climbs toward Davis. Step the recessed storefronts
      // up the grade, keeping the transoms tucked beneath the soffit.
      const [x,,z]=w.point(mid,0,0);
      const base=THREE.MathUtils.clamp(gradeAt(...pierCoordinates(x,z)),.056,1.43);
      const head=base<.99 ? base+2.36 : 3.7;
      const setback=-2.22;
      w.box(reveal,a,b,-.12,base+.14,-2.55,setback+.045);
      if(head<3.7){
        lights(w,a,b,head,3.7,setback,4,[.29,.24,.2],0);
        w.box(frame,a,b,head-.04,head+.06,-2.55,setback+.12);
      }
      // A doorway set back between two display windows, with full
      // height brick returns. All recesses stay behind the pier line.
      const door=i%3===1 ? mid : mid+(i%2 ? 1 : -1)*span*.2;
      for(const [u,v] of [[a,door-.74],[door+.74,b]]){
        lights(w,u,v,base+.14,head,setback,Math.ceil((v-u)/1.55),
          [.54,.45,.34],i%4===2 ? .38:0,i%3===0 ? .035:.009);
      }
      for(const u of [door-.74,door+.74])
        w.box(reveal,u-.075,u+.075,base+.14,head,-2.86,setback+.09);
      lights(w,door-.7,door+.7,base+.14,head,-2.82,2,[.22,.19,.18],0,.015);
      w.box(soffit,door-.74,door+.74,head-.04,head,-2.85,setback);
      w.box(soffit,door-.74,door+.74,base+.1,base+.15,-2.85,setback);
      w.box(masonry,a,l,4.78,7.78,-.73,0);
      w.box(masonry,r,b,4.78,7.78,-.73,0);
      w.box(masonry,mid-.19,mid+.19,4.78,7.78,-.7,.012);
      for(const [left,right] of [[l,mid-.19],[mid+.19,r]]){
        lights(w,left,right,4.78,7.42,-.67,1,i%4===2 ? [.67,.49,.34]:[.23,.18,.16],0);
        w.box(frame,left,right,4.78,4.87,-.65,-.09);
      }
      arch(w,l,r,6.43,.78,7.78,0,.64,false,masonry);
    }
  }

  // Interleave panes and dividers instead of overlapping coplanar quads.
  function roofLights(slope,l,r,mat){
    const strip=(m,x,y)=>batch.quad(m,slope(x,0),slope(y,0),slope(y,1),slope(x,1));
    const step=(r-l)/4;
    strip(frame,l,l+.04);
    for(let j=1;j<=4;j++){
      const x=l+j*step;
      strip(mat,x-step+.04,x-.04);
      strip(frame,x-.04,j===4?r:x+.04);
    }
  }

  // From the Broadway crossing the top two floors read as a repeating
  // set of deep terraces, projecting oriels and tall pierced portals.
  // Keep the recessed wall behind the full height of the terrace glazing.
  function wing(w,count){
    const span=w.length/count;
    w.box(brick,.08,w.length-.08,7.88,14.04,-9.7,-2.76);
    w.box(roof,.04,w.length-.04,14.04,14.24,-9.77,-2.73);
    for(let i=0;i<count;i++){
      const a=span*i,b=a+span,mid=(a+b)/2;
      if(i%3===0){
        // Recess the arched stair window between broad masonry cheeks.
        // The sloping glass projects below it, behind the terrace wall.
        const stack=b-1.96,l=a+.52,r=stack-.32;
        w.box(roof,a,b,7.88,8,-2.79,.02);
        w.box(brick,a,b,8,8.72,-.27,.04);
        w.box(blue,a,b,9.02,9.11,-.12,-.02);
        for(const x of [a+.09,stack-.12])w.box(blue,x,x+.065,8.7,9.05,-.1,-.035);
        w.box(brick,a,l,8,14.52,-2.8,-1.94);
        w.box(brick,r,stack,8,14.52,-2.8,-1.94);
        // Return behind the stack before the next pierced portal so
        // the two silhouettes stay separate from across Broadway.
        w.box(brick,stack,stack+.95,7.9,16.69,-2.81,-.41);
        w.box(blue,stack-.025,stack+.975,16.69,17.28,-2.84,-.38);
        w.box(shadow,stack+.95,b,8,14.52,-2.76,-2.48);
        lights(w,l,r,8,10.42,-.92,3,[.82,.84,.79],.48);
        lights(w,l,r,11.33,14.18,-2.6,1,[.49,.42,.37],0);
        w.box(frame,l,r,12.38,12.47,-2.57,-2.49);
        arch(w,l,r,12.44,1.49,14.52,-1.94,.66);
        w.box(shadow,l,r,10.42,11.34,-2.75,-1.94);
        const slope=(x,t)=>w.point(x,10.42+t*.95,-.87-t*1.1);
        roofLights(slope,l,r,metal);
        for(const x of [l,r]){
          batch.triangle(reveal,slope(x,0),slope(x,1),w.point(x,10.42,-1.97));
          w.box(brick,x-.045,x+.045,8,10.42,-2.76,-.91);
        }
        // Repeat the end gable along the wing. Its ridge runs parallel
        // to the street, behind the taller brick portal and chimney.
        const endWall=gableRoof(w,i ? a : .08,stack+.95);
        if(!i)gable(endWall);
        continue;
      }

      const end=i%3===1 ? 14.64 : 14.03;
      const portal=i%3===1;
      const setback=portal ? -2.43 : -.95;
      piercedWall(w,a,mid+.03,7.91,end,-2.8,setback,a+.15,mid-.12,[[8.44,10.58],[11.54,13.68]]);
      w.box(brick,mid+.03,b,7.91,end,-2.8,-.95);
      // A continuous full-height bay with angled glass cheeks and a
      // pale underside, paired with the setback blue-framed windows.
      const left=mid+.32,right=b-.62;
      const cheek=(u,v)=>{
        const [x,,z]=w.point(u,0,v);
        return [x,z];
      };
      const edge=[cheek(mid-.04,-.96),cheek(left,.59),cheek(right,.59),cheek(b-.26,-.96)];
      // The brick bay projects over a light slab and a dark soffit.
      batch.floor(soffit,edge,7.84);
      batch.floor(lintel,edge,8.01);
      batch.floor(roof,edge,end);
      for(let j=1;j<edge.length;j++){
        const face=wall(edge[j-1],edge[j]);
        const width=face.length;
        face.panel(lintel,0,width,7.84,8.01);
        // Fold the parapet around the angled cheeks of each projecting
        // bay. The metal roof behind it sits below the masonry upstand.
        face.box(brick,0,width,end,end+.28,-.16,0);
        face.box(blue,0,width,end+.28,end+.36,-.18,.025);
        for(const [lo,hi] of [[8.01,8.72],[10.84,11.76],[13.76,end]])
          face.panel(brick,0,width,lo,hi);
        for(const y of [8.72,11.76])
          lights(face,0,width,y,y+(y===8.72?2.12:2),.008,j===2?2:1,[1.08,.80,.58]);
      }
      for(const y of [8.44,11.54]){
        lights(w,a+.15,mid-.12,y,y+2.14,setback,3,portal?[.35,.34,.28]:[.76,.78,.76]);
        w.box(blue,a+.11,mid-.08,y-.34,y,setback-.03,portal?-.87:-.43);
      }
      w.box(roof,a,b,end,end+.12,-2.83,-.86);
      if(portal){
        w.box(shadow,a,b,14.24,end+.12,-9.7,-2.83);
        // The brick portal continues down between two bays. Set it
        // forward so the arch casts a shadow into the two-storey recess.
        const l=a+.08,r=mid+.03,d=.68;
        for(const x of [l-.42,r]){
          w.box(brick,x,x+.42,7.95,16.81,-1.01,d);
          w.box(reveal,x,x+.42,7.95,14.57,-2.47,-1.01);
        }
        w.box(brick,l,r,13.76,14.57,-2.47,d);
        w.box(soffit,l,r,13.67,13.76,-2.47,d);
        w.box(lintel,l,r,7.91,8.08,-2.47,d);
        arch(w,l,r,14.57,1.96,16.81,d,.36,true);
        const center=(l+r)/2;
        w.box(brick,center-.09,center+.09,14.57,16.55,.28,d+.01);
        w.box(brick,l-.42,r+.42,16.81,16.95,-1.04,d+.03);
        w.box(blue,l,r,14.91,15,.39,.47);
        w.box(blue,l,r,15.24,15.31,.39,.47);
      }
    }
  }

  // The exposed end of each wing turns back over the arcade with a
  // projecting oriel and a short pitched roof behind the brick gable.
  function gableRoof(side,a,b){
    const point=d=>{const [x,,z]=side.point(a,0,d);return [x,z];};
    const w=wall(point(-9.7),point(-1.94));
    pitchedRoof(w,0,w.length,14.52,15.99,0,a-b);
    side.box(shadow,a,b,14.21,14.52,-9.7,-2.02);
    side.box(soffit,a,b,14.41,14.53,-2.04,-1.74);
    return w;
  }
  function gable(w){
    for(const a of [.48,4.98]){
      piercedWall(w,a,a+2.23,8.33,10.85,0,.58,a+.12,a+2.11,[[8.93,10.78]]);
      w.box(lintel,a,a+2.23,8.24,8.34,0,.6);
      lights(w,a+.12,a+2.11,8.93,10.78,.58,2,[1.35,1.35,1.24]);
      lights(w,a+.17,a+2.06,11.64,13.47,.07,2,[1.34,1.2,1.09]);
      batch.quad(roof,w.point(a,10.84,.64),w.point(a+2.23,10.84,.64),
        w.point(a+2.23,11.37,.02),w.point(a,11.37,.02));
    }
    w.box(brick,3.26,4.19,8.03,15.96,0,.35);
    w.box(blue,3.23,4.22,15.96,16.29,-.18,.39);
  }

  // The parapet projects slightly above the sheet-metal roof. Close
  // the rake on the street side so the roof never cuts across the brick.
  function pitchedRoof(w,a,b,eave,peak,d,back){
    const mid=(a+b)/2;
    for(const z of [d,back])
      batch.triangle(brick,w.point(a,eave,z),w.point(mid,peak,z),w.point(b,eave,z));
    for(const x of [a,b]){
      const plane=(t,z)=>w.point(x+(mid-x)*t,eave+(peak-eave)*t,z);
      batch.quad(metal,plane(0,d-.12),plane(1,d-.12),plane(1,back),plane(0,back));
      const raised=t=>{const p=plane(t,d);p[1]+=.13;return p;};
      batch.quad(brick,plane(0,d),plane(1,d),raised(1),raised(0));
      batch.quad(brick,raised(0),raised(1),plane(1,d-.12),plane(0,d-.12));
    }
  }

  // The campus aerial shows roof mass behind the last terrace step.
  // Estimate its two pitches and projecting windows from the NorthPark
  // street elevation. End at the back plane of the Broadway wing.
  function waterfrontReturn(w,end){
    for(const [a,b,eave,peak,d] of [[0,5.4,14.12,15.61,-1.38],[5.4,end,14.64,16.05,-1.04]]){
      if(a===0)piercedWall(w,a,b,7.91,eave,-9.6,d,.87,3.46,[[11.72,13.65]]);
      else w.box(brick,a,b,7.91,eave,-9.6,d);
      pitchedRoof(w,a,b,eave,peak,d,-9.6);
    }
    // A tall stair light separates the sloping glass bay from the
    // two-storey oriel. The chimney screens the joint at the terrace.
    piercedWall(w,4.02,6.33,7.92,15.02,-2.1,-.62,4.56,5.35,[[9.12,14.28]]);
    lights(w,4.56,5.35,9.12,14.28,-.62,1,[1.32,1.38,1.17]);
    w.box(brick,end-.86,end,7.91,16.13,-3.93,-.47);
    w.box(blue,end-.91,end+.04,16.13,16.48,-3.96,-.43);
    lights(w,.87,3.46,11.72,13.65,-1.38,2,[1.38,1.26,1.18]);
    for(const [a,b,top,back] of [[.61,3.69,10.72,-1.38],[6.65,end-1.16,13.69,-1.04]]){
      const front=.48;
      w.box(lintel,a,b,7.82,7.97,back,front);
      w.box(brick,a,b,7.97,8.76,back,front);
      if(top>11)w.box(brick,a,b,10.72,11.74,back,front);
      const rows=top>11?[[8.76,10.72],[11.74,top]]:[[8.76,top]];
      for(const [y,head] of rows){
        lights(w,a,b,y,head,front,2,[1.16,1.03,.88]);
        for(const x of [a,b]){
          const edge=z=>{const [u,,v]=w.point(x,0,z);return [u,v];};
          const cheek=x===a?wall(edge(back),edge(front)):wall(edge(front),edge(back));
          lights(cheek,0,cheek.length,y,head,0,1,[.76,.71,.61]);
        }
      }
      const slope=(x,t)=>w.point(x,top+.79*t,front+.07+(back-front-.07)*t);

      for(const x of [a,b])
        batch.triangle(reveal,slope(x,0),slope(x,1),w.point(x,top,back));
      roofLights(slope,a,b,top>11?metal:lintel);
    }
  }

  batch.floor(roof,ring,7.9);
  batch.floor(lintel,ring,.056);
  // The clipped corner runs close to perpendicular to the ordinary
  // brick UV axis. Keep the course height but turn the bond with it.
  const corner=brick.clone(),chamfer=sides[5];
  corner.userData.wallBasis=[chamfer.tx-chamfer.tz,chamfer.tz+chamfer.tx];
  for(const [i,w] of sides.entries()){
    if(i>=7 || w.length<4){
      w.box(brick,0,w.length,-1,7.91,-.35,0);
      continue;
    }
    arcade(w,Math.round(w.length/6.3),w===chamfer ? corner : brick);
  }
  // Set back the upper floors from the clipped corner.
  wing(sides[0],6);
  wing(sides[2],4);
  wing(sides[6],12);
  // Continue the terrace around the chamfer. The pitched return faces
  // Broadway from behind the terrace, leaving the courtyard open above.
  const terraceStart=sides[4].length-6.74;
  for(const [w,start] of [[sides[4],terraceStart],[sides[5],0]]){
    w.box(w===chamfer ? corner : brick,start,w.length,7.9,8.72,-.36,.03);
    w.box(blue,start,w.length,9.02,9.11,-.14,-.04);
    for(let i=0;i<=4;i++){
      const x=start+(w.length-start)*i/4;
      w.box(blue,x-.04,x+.04,8.7,9.08,-.12,-.04);
    }
  }
  waterfrontReturn(sides[4],terraceStart);
  frontageTrees(parent,batch,solid,gradeAt);
  glass.finish(parent,'Broadway corner glazing');
}

// Follow the grade behind the existing walk. The aerial shows a short
// break at the corner, then a continuous line beside the Broadway arcade.
function frontageTrees(parent,batch,solid,gradeAt){
  const sites=[
    [-329,-52.4,7.4],[-323,-54,6.7],[-303,-50.4,5.8],
    [-291,-51.6,6.7],[-284,-52,7.8],[-277,-51,6.1],[-269,-51,7.7],
    // The tree belt along the west shoulder opposite Pier 7 is broken
    // at the drive. Heights and spacing follow the pier and aerial views.
    [-260,-51.2,9.4],[-254,-51.5,8.8],[-246,-52,11.8],[-241,-51.2,10.6],
    [-234,-51.5,8.1],[-225,-51.6,8.8],[-219,-51.4,7.4],
    [-202,-51.2,6.6],[-195,-51.1,7.5],[-188,-51.2,7.9],
    [-363,-51.5,7.8],[-369,-50.6,6.1],
  ];
  for(let j=0;j<8;j++){
    const v=-65-6.7*j;
    sites.push([-334+(v+65)*.516,v,6.8+.6*Math.cos(j*2.1)]);
  }
  const wood=solid('#665747');
  const map=new THREE.TextureLoader().load(new URL('./textures/telegraph-canopy.webp',import.meta.url).href);
  map.colorSpace=THREE.SRGBColorSpace;
  const material=new THREE.MeshBasicMaterial({map,alphaTest:.38,side:THREE.DoubleSide});
  // Use the leafy part of the first atlas cell above solid trunks.
  // Keep the perimeter inside the cell even in the lower mip levels.
  const geometry=new THREE.PlaneGeometry(1,1);
  const uv=geometry.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,.005+.49*uv.getX(i),.22+.78*uv.getY(i));
  const mesh=new THREE.InstancedMesh(geometry,material,sites.length*4);
  const patches=[];
  sites.forEach(([u,v,h],i)=>{
    const [x,z]=xy([u,v]);
    const grade=gradeAt(u,v);
    patches.push([x,z,.69,.69],[x,z,1.85,1.75]);
    turned(batch,wood,x,z,[[grade-.15,.22],[grade+2,.14],[grade+3.7,.06]],8);
    for(let j=0;j<4;j++){
      const matrix=new THREE.Matrix4().makeRotationY(i*2.4+j*Math.PI/4);
      const height=h*(.75+.03*Math.sin(i+j));
      matrix.scale(new THREE.Vector3(h*.88,height,1)).setPosition(x,grade+2+height/2,z);
      mesh.setMatrixAt(i*4+j,matrix);
      mesh.setColorAt(i*4+j,new THREE.Color(1.42-.14*j,1.35-.12*j,.51));
    }
  });
  const shade=contactPatches(patches);
  const pos=shade.geometry.attributes.position;
  for(let i=0;i<pos.count;i++){
    const [u,v]=pierCoordinates(pos.getX(i),pos.getZ(i));
    pos.setY(i,gradeAt(u,Math.min(v,-49))+.021);
  }
  parent.add(mesh,shade);
}
