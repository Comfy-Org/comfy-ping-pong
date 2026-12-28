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
  for(let i=0;i<8;i++){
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

// Recessed blinds show through the deep residential bays in the
// NorthPark photograph. Filter the slats down to broad bands at distance.
// Leave the map translucent so the existing water and sky still reflect.
function terraceShades(){
  const tile=document.createElement('canvas');
  tile.width=256;tile.height=512;
  const ctx=tile.getContext('2d');
  const shadeCloth=(x,light,dark)=>{
    const cloth=ctx.createLinearGradient(x,0,x+64,0);
    for(const t of [0,.5,1])cloth.addColorStop(t,dark);
    for(const t of [.16,.36,.64,.84])cloth.addColorStop(t,light);
    return cloth;
  };
  for(let i=0;i<4;i++){
    const x=i*64,drop=[245,161,89,216][i];
    ctx.globalAlpha=.81;
    ctx.fillStyle=shadeCloth(x,'#d2ccba','#77746e');
    ctx.fillRect(x,0,64,drop);
    ctx.globalAlpha=.31;
    ctx.fillStyle='#42474a';
    for(let y=0;y<drop;y+=8)ctx.fillRect(x,y,64,2);
    ctx.globalAlpha=.56;
    ctx.fillRect(x,drop,64,4);
  }
  // The arcade has darker glass under a continuous projecting slab.
  // Keep the reflected sky visible at the sill and the head in shade.
  for(const x of [0,128]){
    const shadow=ctx.createLinearGradient(x,256,x,512);
    shadow.addColorStop(0,'rgba(15,12,11,.92)');
    shadow.addColorStop(.35,'rgba(25,18,15,.50)');
    shadow.addColorStop(.82,'rgba(46,33,26,.24)');
    shadow.addColorStop(1,'rgba(18,16,14,.68)');
    ctx.globalAlpha=1;
    ctx.fillStyle=shadow;
    ctx.fillRect(x,256,64,256);
    if(x===128){
      ctx.globalAlpha=.67;
      ctx.fillStyle=shadeCloth(x,'#b9925c','#806449');
      ctx.fillRect(x,256,64,146);
    }
  }
  const map=new THREE.CanvasTexture(tile);
  map.colorSpace=THREE.SRGBColorSpace;
  return map;
}

// First east/north vertex of the adjoining OSM block, shared with the skyline.
export const commonsKey='-469,675.7';

export function buildBroadwayCorner(batch,wall,solid,parent,opposite,gradeAt,commons){
  const ring=podium.map(xy);
  const sides=ring.map((p,i)=>wall(p,ring[(i+1)%ring.length]));
  const brick=broadwayBrick(solid,sides[0]);
  // Keep the arcade's warm brick separate from the Davis skyline.
  brick.color.set('#ffefe6');
  brick.emissive.set('#99837a');
  const blue=solid('#37607c',.45),frame=solid('#242326'),lintel=solid('#c4b49d'),roof=solid('#776b62');
  blue.emissive.set('#1f4564');
  const reveal=brick.clone();
  reveal.color.set('#7e7265');
  reveal.emissive.set('#332c29');
  const metal=solid('#848a92',.64),soffit=solid('#64554a');
  const shadow=brick.clone();
  shadow.color.set('#a9a1a0');
  shadow.emissive.set('#473b33');
  const glass=new CurtainWallGlazing([reflectionBox(opposite,10.8)],{waterLevel:-2.2,backingMap:terraceShades()});

  function lights(w,a,b,y,h,d,n,tint,blind,glow=0){
    // The view down Pier 7 spans over 300 m. Leave an actual opening
    // behind the glass so its frame cannot bleed through at that range.
    w.panel(frame,a,b,y,y+.08,d);
    w.panel(frame,a,b,h-.08,h,d);
    w.panel(frame,a,a+.07,y+.08,h-.08,d);
    w.panel(frame,b-.07,b,y+.08,h-.08,d);
    const seed=w.origin[0]+a*17+y*37;
    const shade=blind==null && y>8 && Math.sin(seed)>-.52;
    const bank=Math.floor(Math.abs(seed)*7)%4;
    const backing=y<8 ? (y>=4 && tint[0]>.5 ? 2 : 0) : shade ? bank : -1;
    const bottom=y<8 ? 0 : .5;
    glass.addPanel(w,[a+.07,b-.07],[y+.08,h-.08],{
      depth:d,columns:[0,n],rows:[0,1],filter:tint,
      // Vary the blind by bay in world space, including the small
      // oriel faces whose local coordinates all start at zero.
      blindDrop:blind ?? 0,
      backingRect:backing<0 ? undefined :
        [(backing+.06)/4,bottom+.005,(backing+.94)/4,bottom+.495],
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
      arch(w,l,r,6.33,.62,7.78,0,.67,false,masonry);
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

  // Window boxes project out of the brick, with a glazed return at
  // either end. A bronze-framed lean-to runs back to the upper sill.
  const bronze=solid('#836548',.52),skylight=solid('#937e61',.42);
  function sunroom(w,l,r,lo,hi,back,front,rise){
    const slope=(x,t)=>w.point(x,hi+t*rise,front+.045+(back-front-.045)*t);
    roofLights(slope,l,r,skylight);
    lights(w,l,r,lo,hi,front,3,[.83,.96,.99]);
    w.box(bronze,l,r,hi-.095,hi,front-.08,front+.065);
    for(const x of [l,r]){
      const side=d=>{const [a,,b]=w.point(x,0,d);return [a,b];};
      const cheek=x===l ? wall(side(back),side(front)) : wall(side(front),side(back));
      lights(cheek,0,cheek.length,lo,hi,0,1,[.98,1.1,1.03],.74);
      batch.triangle(skylight,slope(x,0),slope(x,1),w.point(x,hi,back));
    }
  }

  // Mitre the slab, parapet and coping on the clipped corner. Take
  // the intersection of each pair of offset lines at every fold so
  // the outside face and underside share the same silhouette.
  function terrace(runs){
    // The corner balcony oversails both sets of arches in the street
    // photograph. Return the deeper slab into the adjoining masonry.
    const projection=runs.length>1 ? .72 : 0;
    const mitre=(w,next,d)=>next ? d*(w.tx*next.tz-w.tz*next.tx)/(1+w.tx*next.tx+w.tz*next.tz) : 0;
    for(const [i,[w,a,b]] of runs.entries()){
      const prior=runs[i-1]?.[0],next=runs[i+1]?.[0];
      const offset=d=>d<0 ? d : d+projection;
      const line=(depth,h)=>{
        const d=offset(depth);
        return [w.point(a-mitre(w,prior,d),h,d),w.point(b-mitre(w,next,d),h,d)];
      };
      const masonry=w===chamfer?corner:brick;
      const fold=profile=>{
        for(let j=1;j<profile.length;j++){
          const [d,y,mat]=profile[j];
          const [l,r]=line(...profile[j-1]),[u,v]=line(d,y);
          batch.quad(mat,l,r,v,u);
        }
      };
      fold([[-.12,7.76],[.53,7.76,soffit],[.53,7.98,lintel],[.49,7.98,lintel],
        [.49,8.81,masonry],[.21,8.81,masonry],[.21,8,shadow],[-.12,8,roof]]);
      fold([[.35,9.05],[.35,9.14,blue],[.43,9.14,blue],[.43,9.05,blue],[.35,9.05,blue]]);
      // Close the two exposed slab ends at the transition to the bays.
      for(const [x,open] of [[a,!prior],[b,!next]]){
        if(open)batch.quad(soffit,w.point(x,7.76,-.12),w.point(x,7.76,offset(.53)),
          w.point(x,7.98,offset(.53)),w.point(x,7.98,-.12));
      }
      const count=Math.ceil((b-a)/2.3);
      for(let j=0;j<=count;j++){
        const x=a+.08+(b-a-.16)*j/count;
        w.box(blue,x-.03,x+.03,8.81,9.06,offset(.37),offset(.42));
      }
      if(!prior)w.box(brick,a,a+.12,7.98,8.81,-.26,offset(.49));
      if(!next)w.box(brick,b-.12,b,7.98,8.81,-.26,offset(.49));
    }
  }

  // From the Broadway crossing the top two floors read as a repeating
  // set of deep terraces, projecting oriels and tall pierced portals.
  // Keep the recessed wall behind the full height of the terrace glazing.
  function wing(w,count){
    const span=w.length/count;
    // Leave room for the deep window reveals in the Davis end wall.
    const cut=w===sides[6] ? .94 : 0;
    w.box(brick,.08,w.length-.08-cut,7.88,14.04,-9.7,-2.76);
    w.box(roof,.04,w.length-.04-cut,14.04,14.24,-9.77,-2.73);
    for(let i=0;i<count;i++){
      const a=span*i,b=a+span,mid=(a+b)/2;
      if(i%3===0){
        // Recess the arched stair window between broad masonry cheeks.
        // The sloping glass projects below it, behind the terrace wall.
        const stack=b-1.83,l=a+.76,r=stack-.46;
        // The terrace slab projects beyond the arcade below, leaving
        // a deep shadow over the paired segmental windows.
        w.box(roof,a,b,7.91,8,-2.79,-.12);
        if(i===0 && w===sides[6]){
          terrace([[sides[4],terraceStart,sides[4].length],[chamfer,0,chamfer.length],[w,a,b]]);
        }else terrace([[w,a,b]]);
        w.box(brick,a,l,8,14.52,-2.8,-1.94);
        w.box(brick,r,stack,8,14.52,-2.8,-1.94);
        w.box(brick,stack,stack+1.05,7.9,16.86,-2.81,-.21);
        w.box(blue,stack-.035,stack+1.085,16.86,17.48,-2.84,-.18);
        w.box(shadow,stack+1.05,b,8,14.52,-2.76,-2.48);
        lights(w,l,r,11.42,14.18,-2.48,1,[.55,.56,.55],0);
        w.box(frame,l,r,12.38,12.47,-2.47,-2.39);
        w.box(frame,(l+r)/2-.034,(l+r)/2+.034,11.42,12.42,-2.48,-2.4);
        arch(w,l,r,12.44,1.49,14.52,-1.94,.54);
        w.box(shadow,l,r,10.42,11.43,-2.75,-1.94);
        sunroom(w,l,r,8,10.42,-1.94,-.54,1.02);
        // Repeat the end gable along the wing. Its ridge runs parallel
        // to the street, behind the taller brick portal and chimney.
        const endWall=gableRoof(w,i ? a : .08,stack+.95,i ? 0 : 3.85);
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
        // Blue spandrels cast a shadow on the recessed windows below.
        const edge=portal ? -.79 : -.38;
        w.box(soffit,a+.11,mid-.08,y-.46,y-.37,setback,edge);
        w.box(blue,a+.11,mid-.08,y-.37,y,setback-.03,edge);
        const joint=(a+mid)/2;
        w.panel(metal,joint-.02,joint+.02,y-.34,y-.03,edge+.012);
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
  function gableRoof(side,a,b,step){
    const point=d=>{const [x,,z]=side.point(a,0,d);return [x,z];};
    const w=wall(point(-9.7),point(-1.94));
    if(step){
      // The short rear pitch dies into the taller stair volume.
      pitchedRoof(w,0,step,14.52,15.35,-2.1,a-b);
      w.box(shadow,0,step,14.21,14.52,a-b,-2.1);
      w.box(brick,step,step+.22,14.03,14.52,-2.1,0);
    }
    pitchedRoof(w,step,w.length,14.52,15.99,step ? .18 : 0,a-b);
    w.box(shadow,step,w.length,14.21,14.52,a-b,0);
    side.box(soffit,a,b,14.35,14.52,-2.04,-1.57);
    return w;
  }
  function gable(w){
    const edge=w.length-.36;
    // The stair head steps up independently of the sunroom gable.
    // Set the stair glass into the brick and cut back the roof between
    // the two ridges to leave the recessed landing visible from below.
    piercedWall(w,0,2.42,8,15.53,-2.1,.47,.56,1.69,[[9.12,12.32],[13.76,15.14]]);
    pitchedRoof(w,0,2.42,15.53,16.19,.47,-2.1);
    lights(w,.56,1.69,13.76,15.14,.29,2,[1.12,1.15,1.06],.96);
    lights(w,.56,1.69,9.12,12.32,.29,1,[1.08,1.17,1.12],.62);
    piercedWall(w,2.42,3.85,8,14.03,-1.1,.23,2.78,3.46,[[9.26,13.64]]);
    lights(w,2.78,3.46,9.26,13.64,.08,1,[1.16,1.25,1.19],.45);
    w.box(blue,2.42,3.85,14.03,14.17,-.2,.29);
    w.box(shadow,2.42,3.85,14.17,15.22,-2.16,-2.10);
    w.box(blue,2.42,3.85,15.19,15.31,-2.16,.20);
    // Continue the gable face down to the sloping glass. The roof
    // support behind this face would otherwise show above the window.
    const l=4.05,r=edge-.48;
    piercedWall(w,3.85,w.length,11.34,14.52,.012,.18,l+.1,r-.09,[[11.76,13.5]]);
    w.box(lintel,l,r,7.85,8.01,0,1.12);
    w.box(brick,l,r,8.01,8.73,0,1.08);
    sunroom(w,l,r,8.73,10.54,.01,1.08,.83);
    lights(w,l+.1,r-.09,11.76,13.50,.07,2,[1.15,1.19,1.12],.8);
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

  // Looking inland from Pier 7, the brick wing turns along the gap
  // between the two courts. Fit three stepped groups to the existing
  // podium, stopping at the back of the projecting waterfront gable.
  // Depths and pitches estimated from the JLL aerial and street view.
  function pierSevenReturn(w){
    const span=(w.length-9.78)/6;
    for(let i=0;i<6;i++){
      const a=i*span,b=a+span,mid=(a+b)/2;
      const inset=i%2 ? 1.18 : 2.04;
      const eave=[13.98,14.48,14.26][Math.floor(i/2)];
      const stack=mid+.68;
      const windows=[[8.78,10.76],[11.64,13.43]];
      const front=-inset,back=-10.18;
      // A recessed loggia and a glazed projecting room share each
      // pitched bay. The masonry party walls close the changes in depth.
      for(const [l,r] of [[a,mid],[stack,b]]){
        const d=l===a ? front-.92 : front;
        piercedWall(w,l,r,7.91,eave,back,d,l+.54,r-.54,windows);
        lights(w,l+.54,r-.54,11.64,13.43,d-.27,3,[.89,.94,1.03]);
        if(l===a){
          lights(w,l+.54,r-.54,8.78,10.76,d-.27,3,[.62,.67,.72]);
          terrace([[w,l,r]]);
        }else{
          w.box(shadow,l+.54,r-.54,8,8.78,d,d+1.03);
          sunroom(w,l+.54,r-.54,8.78,10.76,d,d+1.03,.76);
        }
      }
      w.box(roof,a,b,7.91,8,front-.98,-.11);
      pitchedRoof(w,a,b,eave,eave+1.32,front-.92,back);
      // Close the short return below the rake above the projecting room.
      w.box(brick,stack,b,eave,eave+.14,front-.93,front);
      const top=i%2 ? 16.54 : 15.94;
      w.box(brick,mid,stack,7.91,eave,back,-.54);
      w.box(brick,mid,stack,eave,top,front-1.1,-.54);
      w.box(blue,mid-.04,stack+.04,top,top+.43,front-1.14,-.5);
    }
  }

  // Across the tracks from Pier 7. The aerial shows two long groups
  // with offset wings on a common podium. Keep the distant courtyard
  // banks in BroadwaySkyline, but model the exposed face at street scale.
  // Heights and bay depths are estimates from the Pacific elevation.
  function commonsFront(w){
    const L=w.length, deck=4.6, span=(L-6)/8;
    const sill=deck+6.24;
    // The podium follows the OSM line. Recess its banks of lights
    // behind a single masonry head, in shade under the planted deck.
    w.box(shadow,0,L,-.2,1.48,-.94,0);
    for(let i=0;i<16;i++){
      const a=L*i/16,b=L*(i+1)/16;
      const l=a+.42,r=b-.42;
      w.box(brick,a,l,1.48,deck,-.94,0);
      w.box(brick,r,b,1.48,deck,-.94,0);
      arch(w,l,r,3.69,.46,deck,0,.84);
      lights(w,l,r,1.48,4.18,-.84,3,[.34,.39,.43],0);
    }
    w.box(lintel,0,L,deck-.13,deck,-.26,.18);

    // Pair projecting masonry stacks with recessed balconies. At
    // the two ends and the centre, pull the rooms back to expose
    // terraces on both sides of the glazed roof slopes.
    for(let i=0;i<8;i++){
      const a=2+i*span+(i>=4?2:0), b=a+span;
      const face=-[3.7,1.46,2.3,4.25,3.16,1.4,1.88,3.63][i];
      const eave=deck+[9.36,10.18,9.62,9.08,9.94,9.28,10.42,9.52][i];
      const left=a+.56,right=b-1.32,mid=left+(right-left)*(i%2 ? .58 : .42);
      const high=eave+(i%3===0?1.84:1.12);
      // Solid end walls extend to the court and close every step
      // between dissimilar eave heights. The slot at centre stays open.
      w.box(brick,a,left,deck,eave,-19,face);
      w.box(brick,right,b,deck,eave,-19,face);
      w.box(brick,right,b,eave,high,face-2.7,face);
      w.box(blue,right-.03,b+.03,high,high+.21,face-2.74,face+.04);
      w.box(brick,left,right,deck,eave,-19,-18.7);
      // Return the roof between the party walls to the foot of
      // the stack. The low parapet faces the planted courtyard.
      const cap=face-2.2;
      w.box(roof,left,right,eave-.22,eave,-18.72,cap);
      w.box(brick,left,right,eave-.22,eave+.23,-19,-18.72);
      w.box(brick,right,b,eave,eave+.23,-19,face-2.7);
      w.box(reveal,left,right,deck,deck+.32,face-1.7,face);
      lights(w,left,right,deck+.32,deck+2.92,face-1.58,4,[.52,.59,.67],0);
      for(const x of [left,right-.16])
        w.box(shadow,x,x+.16,deck+.32,deck+2.92,face-1.63,face);
      w.box(soffit,left,right,deck+2.92,deck+3.1,face-1.7,face+.29);
      w.box(brick,left,right,deck+3.1,deck+3.75,face-.52,face+.26);
      w.box(lintel,left,right,deck+3.75,deck+3.85,face-.52,face+.31);
      lights(w,left,mid,deck+3.85,sill,face-.46,2,[.84,.95,1.02]);
      w.box(brick,mid,mid+.42,deck+3.85,sill,face-.56,face);
      w.box(brick,mid+.42,right,deck+3.66,deck+3.85,face,face+.94);
      sunroom(w,mid+.42,right,deck+3.85,sill-.62,face,face+.94,.62);
      w.box(frame,left,right,sill-.06,sill+.08,face-.53,face+.08);
      const slope=(x,t)=>w.point(x,sill+.08+(eave-sill-.08)*t,face-2.2*t);
      roofLights(slope,left,right,i%3===0?metal:blue);
    }
  }

  // Turn the NorthPark arcade around Davis. The pavement rises at
  // mid-block, so the shop heads sit higher under this colonnade.
  // Keep paired segmental openings above the deeper ground floor.
  function davisArcade(w){
    const span=w.length/13;
    w.box(soffit,0,w.length,4.14,4.27,-2.83,-.02);
    w.box(lintel,0,w.length,4.27,4.43,-2.85,.09);
    w.box(brick,0,w.length,4.43,4.98,-.82,0);
    w.box(lintel,0,w.length,7.77,7.91,-.82,.09);
    for(let i=0;i<13;i++){
      const a=i*span,b=a+span,mid=(a+b)/2;
      const [x,,z]=w.point(mid,0,0);
      const sill=gradeAt(...pierCoordinates(x,z))+.07;
      const door=i%3===1;
      const depth=door ? -2.74 : -2.12;
      w.box(reveal,a,b,0,sill,-2.87,depth+.04);
      for(const l of [a,b-.48]){
        w.box(brick,l,l+.48,0,4.27,-.94,0);
        w.box(reveal,l,l+.48,0,4.14,-2.86,door ? -.94 : -2.1);
        w.box(brick,l,l+.48,4.98,7.77,-.82,0);
      }
      lights(w,a+.48,b-.48,sill,4.14,depth,door ? 4 : 3,[.47,.43,.37],0,door ? .04 : .012);
      w.box(brick,mid-.17,mid+.17,4.98,7.77,-.82,0);
      for(const [l,r] of [[a+.48,mid-.17],[mid+.17,b-.48]]){
        lights(w,l,r,4.98,7.35,-.72,2,[.37,.32,.29],0);
        w.box(frame,l,r,4.98,5.06,-.74,-.05);
      }
      arch(w,a+.48,b-.48,6.46,.69,7.77,0,.72);
    }
  }

  // Estimate the Davis return from the campus aerial and Broadway
  // elevation. A stair lantern terminates the Broadway roof. Alternate
  // recessed loggias with glazed projecting bays around the roof court.
  function davisWing(w){
    const rows=[[8.78,10.72],[11.63,13.61]];
    piercedWall(w,2.74,7.13,7.9,14.38,-1.07,-.04,3.26,6.56,rows);
    w.box(lintel,3.26,6.56,8.58,8.78,-.04,1.04);
    sunroom(w,3.26,6.56,8.78,10.72,-.04,1.04,.88);
    lights(w,3.26,6.56,11.63,13.61,-.37,3,[.96,1.02,1.12]);
    pitchedRoof(w,2.74,7.13,14.38,15.79,-.04,-5.8);
    w.box(shadow,2.74,7.13,14.24,14.38,-5.8,-1);
    piercedWall(w,7.13,9.78,7.9,16.1,-1.08,.46,7.84,9.03,[[9.08,15.38]]);
    lights(w,7.84,9.03,9.08,15.38,.07,2,[.78,.94,1.12],.34);
    w.box(brick,7.13,9.78,14.24,16.1,-5.8,-1.08);
    pitchedRoof(w,7.13,9.78,16.1,16.92,.46,-5.8);

    const span=(w.length-9.78-10.32)/5;
    for(let i=0;i<5;i++){
      const a=9.78+span*i,b=a+span,mid=(a+b)/2;
      const d=i%2 ? -4.32 : -1.48;
      const eave=i%2 ? 14.08 : 14.57;
      const back=i===2 ? -19.5 : -12.4;
      w.box(roof,a,b,7.9,8,d,-.1);
      terrace([[w,a,mid-.46]]);
      for(const [l,r] of [[a,mid-.46],[mid+.46,b]]){
        const left=l+.66,right=r-.66;
        piercedWall(w,l,r,8,eave,back,d,left,right,rows);
        lights(w,left,right,11.63,13.61,d-.36,3,[.86,.95,.98]);
        if(l===a){
          lights(w,left,right,8.78,10.72,d-.36,3,[.57,.61,.65]);
          w.box(blue,left,right,11.25,11.63,d,d+.31);
        }else{
          w.box(brick,left,right,8,8.78,d,d+1.23);
          sunroom(w,left,right,8.78,10.72,d,d+1.23,.85);
        }
      }
      pitchedRoof(w,a,b,eave,eave+1.57,d,back);
      // Keep the chimney forward of the ridge, with the lower part
      // closing the party wall all the way back to the courtyard.
      const top=i%2 ? 16.05 : 17.02;
      w.box(brick,mid-.46,mid+.46,8,eave,back,d-.8);
      w.box(brick,mid-.46,mid+.46,8,top,d-.8,d+1.41);
      w.box(blue,mid-.51,mid+.51,top,top+.46,d-.85,d+1.46);
    }
  }

  batch.floor(roof,ring,7.9);
  batch.floor(lintel,ring,.056);
  // The terrace and shop headers project over the arcade beyond
  // the dynamic shadow range. Keep the brick shaded beneath both.
  brick.onBeforeCompile=shader=>{
    shader.vertexShader='varying float arcadeY;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n arcadeY=position.y;');
    shader.fragmentShader='varying float arcadeY;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
      float upperShade=smoothstep(6.47,7.76,arcadeY)*(1.-step(7.91,arcadeY));
      float shopShade=smoothstep(2.8,3.84,arcadeY)*(1.-step(4.,arcadeY));
      float eaves=smoothstep(13.5,14.45,arcadeY)*(1.-step(14.52,arcadeY));
      outgoingLight*=1.-.68*upperShade-.48*shopShade-.13*eaves;
      #include <opaque_fragment>`);
  };
  // The clipped corner runs close to perpendicular to the ordinary
  // brick UV axis. Keep the course height but turn the bond with it.
  const corner=brick.clone(),chamfer=sides[5];
  corner.onBeforeCompile=brick.onBeforeCompile;
  corner.userData.wallBasis=[chamfer.tx-chamfer.tz,chamfer.tz+chamfer.tx];
  for(const [i,w] of sides.entries()){
    if(i===7){
      davisArcade(w);
      continue;
    }
    if(w.length<4){
      w.box(brick,0,w.length,-1,7.91,-.35,0);
      continue;
    }
    arcade(w,Math.round(w.length/6.3),w===chamfer ? corner : brick);
  }
  // Set back the upper floors from the clipped corner.
  const terraceStart=sides[4].length-6.74;
  wing(sides[0],6);
  wing(sides[2],4);
  wing(sides[6],12);
  waterfrontReturn(sides[4],terraceStart);
  davisWing(sides[7]);
  pierSevenReturn(sides[8]);
  if(commons)commonsFront(wall(commons[0],commons[3]));
  frontageTrees(parent,batch,solid,gradeAt);
  glass.finish(parent,'Broadway corner glazing');
}

// Match the top of the graded sidewalk and rise gently towards the arcade.
export const pierSevenBank=v=>1.22+(-56-v)*.009;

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
    [-363,-51.5,7.8],[-369,-52.4,6.1],
    [-363.3,-58.5,8.6],[-364.7,-65,8.2],[-367.7,-72,9.1],
  ];
  for(let j=0;j<8;j++){
    const v=-65-6.7*j;
    sites.push([-334+(v+65)*.516,v,6.8+.6*Math.cos(j*2.1)]);
  }
  // Break the tree line at the parking entrance. Anchor the new
  // crowns and their shade to the planted slope above the curb.
  for(const u of [-442,-435,-416,-409,-398,-390,-384,-376])
    sites.push([u,-52.6+.54*Math.sin(u),6.8+Math.cos(u)]);
  for(const v of [-80,-87,-94,-101])
    sites.push([-365.7+(v+78)*20/38.8-5,v,7.8+.8*Math.sin(v)]);
  // Two narrow crowns break the low tree line in the landward Pier 7
  // photographs. Layer the same foliage at decreasing radii up each
  // trunk, rooted in the planted bank behind the promenade.
  const rowCount=sites.length;
  sites.push([-263.1,-61.3,19.5],[-256.5,-64.7,20.8]);
  const wood=solid('#665747');
  const map=new THREE.TextureLoader().load(new URL('./textures/telegraph-canopy.webp',import.meta.url).href);
  map.colorSpace=THREE.SRGBColorSpace;
  const material=new THREE.MeshBasicMaterial({map,alphaTest:.38,side:THREE.DoubleSide});
  // Use the leafy part of the first atlas cell above solid trunks.
  // Keep the perimeter inside the cell even in the lower mip levels.
  const geometry=new THREE.PlaneGeometry(1,1);
  const uv=geometry.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,.005+.49*uv.getX(i),.22+.78*uv.getY(i));
  const mesh=new THREE.InstancedMesh(geometry,material,4*rowCount+16*(sites.length-rowCount));
  let instance=0;
  const patches=[];
  sites.forEach(([u,v,h],i)=>{
    const [x,z]=xy([u,v]);
    const tall=i>=rowCount;
    const grade=tall ? pierSevenBank(v) : gradeAt(u,v);
    if(tall)patches.push([x,z,1.1,1.1,.51],[x,z,3.2,2.47,.44]);
    else patches.push([x,z,.69,.69],[x,z,1.85,1.75]);
    turned(batch,wood,x,z,[[grade-.15,.22],[grade+2,.14],[grade+3.7,.06]],8);
    const layers=tall ? [[.09,.51,.37],[.28,.50,.35],[.49,.43,.29],[.69,.31,.21]] : [[2/h,.75,.88]];
    for(const [bottom,size,width] of layers){
      for(let j=0;j<4;j++){
        const matrix=new THREE.Matrix4().makeRotationY(i*2.4+j*Math.PI/4+(tall ? bottom*5 : 0));
        const height=h*(size+.03*Math.sin(i+j));
        matrix.scale(new THREE.Vector3(h*width,height,1)).setPosition(x,grade+h*bottom+height/2,z);
        mesh.setMatrixAt(instance,matrix);
        mesh.setColorAt(instance++,tall ? new THREE.Color(.40+bottom*.34,.55+bottom*.36,.37)
          : new THREE.Color(1.42-.14*j,1.35-.12*j,.51));
      }
    }
  });
  const shade=contactPatches(patches);
  const pos=shade.geometry.attributes.position;
  for(let i=0;i<pos.count;i++){
    const [u,v]=pierCoordinates(pos.getX(i),pos.getZ(i));
    const bank=u>=-272 && u<=-239 && v< -56;
    pos.setY(i,(bank ? pierSevenBank(v) : gradeAt(u,Math.min(v,-49)))+.021);
  }
  parent.add(mesh,shade);
}
