// Port of San Francisco floodproofing survey, fig. 27: precast walls, steel
// shutters on 44 ft centres. Heights, plate finishes and the three widened
// south openings are fitted to the south view. OSM way 43008440 fixes the apron.
import * as THREE from 'three';
import { pierPoint as xy } from './PierOne.js';
import { vaultLining } from './PierBulkhead.js';
import { beam, turned } from './WaterfrontFixtures.js';
import { uprightReflection } from './WaterfrontReflections.js';

const eave=7.55, doorPitch=44*.3048;
const wideSection=[[0,eave],[.255,8.12],[.255,9.30],[.5,9.79],[.745,9.30],[.745,8.12],[1,eave]];

export function pier19Reflections(){
  const from=xy([-729.98,33.43]),to=xy([-722.11,264.63]);
  return [uprightReflection(from,to,-2.2,.05,'#49483e'),
    uprightReflection(from,to,.05,eave,'#a6a491')];
}

export function pier23Reflections(){
  const north=xy([-864.99,266.19]),inshore=xy([-861.39,67.78]);
  return [uprightReflection(north,inshore,.05,eave,'#92948f'),
    uprightReflection(xy([-874.77,262.74]),xy([-872.26,55.12]),-2.2,.05,'#58574f')];
}

function tile(url,x,y){
  const map=new THREE.TextureLoader().load(url);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.colorSpace=THREE.SRGBColorSpace;
  map.repeat.set(x,y);
  map.anisotropy=4;
  return map;
}

function wallSurface(w,base,map){
  const mat=base.clone();
  mat.map=mat.emissiveMap=map;
  mat.userData={wallTiling:true,wallBasis:[w.tx,w.tz]};
  return mat;
}

// Pier 19, Port survey fig. 27. Match the pale band of replacement
// concrete, inset sashes and taller shutter cuts visible through the
// parking aisle. Reveal depths and sill heights are estimates.
function freightSide(w,m,south,enlargedBays){
  const cast=wallSurface(w,m.cast,m.wallMap),patch=wallSurface(w,m.patch,m.wallMap);
  const door=wallSurface(w,m.door,m.doorMap),plate=wallSurface(w,m.plate,m.plateMap);
  const sill=5.22,top=6.37;
  // Leave actual openings between the precast panels. Stop the window
  // strip at both sides of each full-height loading bay.
  function lights(a,b,centres){
    let prev=a;
    for(const [x,covered] of centres){
      const l=x-.86,r=x+.86;
      if(l<a+.045 || r>b-.045)continue;
      w.box(cast,prev,l,sill,top,-.27,0);
      prev=r;
      if(covered){
        w.box(plate,l,r,sill,top,-.24,-.058);
        continue;
      }
      w.panel(m.jamb,l,r,sill,top,-.205);
      w.panel(m.glass,l+.04,r-.04,sill+.045,top-.06,-.198);
      w.box(m.steel,l,r,top-.08,top,-.21,-.016);
      for(let k=1;k<4;k++){
        const bar=l+k*(r-l)/4;
        w.panel(m.steel,bar-.022,bar+.022,sill,top-.08,-.16);
      }
      w.panel(m.steel,l,r,5.76,5.81,-.157);
    }
    w.box(cast,prev,b,sill,top,-.27,0);
  }

  const stations=[];
  for(let d=6.3;d<w.length-3.6;d+=doorPitch)stations.push(south?w.length-d:d);
  stations.sort((a,b)=>a-b);
  let edge=0;
  stations.forEach((x,i)=>{
    const enlarged=enlargedBays.includes(i);
    const half=enlarged?3.16:2.32,head=enlarged?6.45:4.78;
    const left=x-half,right=x+half;
    const next=i+1===stations.length?w.length:(x+stations[i+1])*.5;
    const centres=Array.from({length:6},(_,j)=>[
      x+(j-2.5)*doorPitch/6,south && i>=3 && (i<13 || (i===13 && j<2))
    ]);
    for(const [a,b] of [[edge,left],[right,next]]){
      w.box(cast,a,b,.048,sill,-.27,0);
      if(south && i<5){
        // The repair rises in steps between shutters, then dies out
        // below the first run of covered lights (survey fig. 27).
        const height=[2.23,2.36,2.18,2.32,2.02][i];
        w.panel(patch,a,b,.055,height,.012);
      }
      if(enlarged){
        lights(a,b,centres);
        w.box(cast,a,b,top,head,-.27,0);
      }
    }
    if(!enlarged){
      w.box(cast,left,right,head,sill,-.27,0);
      lights(edge,next,centres);
    }
    w.box(cast,edge,next,Math.max(head,top),eave,-.27,0);
    w.panel(m.jamb,left,right,.048,head,-.268);
    w.panel(door,left+.09,right-.09,.10,head-.09,-.25);
    // Turn the shutter reveal back into its tracks. Keep the lintel
    // shade on the shutter even beyond the outdoor shadow camera.
    for(const u of [left,right])w.box(m.steel,u-.07,u+.07,.06,head,-.26,.025);
    w.panel(m.jamb,left+.07,right-.07,head-.27,head-.08,-.24);
    w.box(m.steel,left-.09,right+.09,head-.085,head+.10,-.27,.10);
    w.box(m.jamb,left+.07,right-.07,.055,.16,-.27,-.16);
    edge=next;
  });
  w.box(m.cap,0,w.length,eave-.20,eave+.04,-.12,.13);
}

// Roof fractions run from the south eaves to the north eaves. The same
// section closes the gabled bay end and both sides of the continuous monitor.
function shedRoof(batch,wall,far,m,nearCorners,section=wideSection){
  const near=wall(...nearCorners.map(xy));
  const pt=(end,t,y)=>end.point(t*end.length,y,0);
  for(let i=1;i<section.length;i++){
    const [a,lo]=section[i-1],[b,hi]=section[i];
    const start=pt(near,a,lo),finish=pt(far,a,lo);
    if(a===b){
      const w=wall([start[0],start[2]],[finish[0],finish[2]]),face=a<.5?1:-1;
      const bottom=Math.min(lo,hi),top=Math.max(lo,hi);
      if(m.monitor){
        m.monitor(w,face,bottom,top);
        continue;
      }
      w.panel(m.glass,0,w.length,bottom,top);
      const n=Math.round(w.length/1.15);
      for(let j=0;j<n;j++){
        const x=j*w.length/n;
        if(m.monitorFrame && j%4===0)w.panel(m.monitorFrame,x,x+.15,bottom,top,.11*face);
        else w.panel(m.steel,x,x+.045,bottom,top,.045*face);
      }
      for(const y of [bottom,top-.1])w.box(m.cap,0,w.length,y,y+.1,-.08,.08);
      if(m.monitorFrame){
        // Deep pale hood and shadow line over the continuous high glazing.
        w.box(m.jamb,0,w.length,top-.22,top-.10,-.12,.12);
        w.box(m.cap,0,w.length,top-.10,top+.045,-.26,.26);
      }
      continue;
    }
    const corners=[start,finish,pt(far,b,hi),pt(near,b,hi)];
    if(m.roofPitch)m.roofPitch(i,...corners);
    else batch.quad(m.roof,...corners);
    if(!m.bayEnd)batch.quad(m.cast,pt(far,a,eave),pt(far,b,eave),pt(far,b,hi),pt(far,a,lo));
    batch.quad(m.cast,pt(near,a,eave),pt(near,b,eave),pt(near,b,hi),pt(near,a,lo));
  }
  if(m.bayEnd)return m.bayEnd(far,section);
  far.box(m.cast,0,far.length,.052,eave,-.24,0);
  const mid=far.length/2;
  far.box(m.jamb,mid-3.0,mid+3.0,.055,5.95,0,.06);
  far.panel(m.endDoor,mid-2.89,mid+2.89,.10,5.84,.065);
  // Six cast piers rise just above the gabled parapet (district survey, section 7).
  const shoulder=section[2][0];
  for(const [t,h] of [[.012,eave],[.135,7.85],[shoulder,9.30],[1-shoulder,9.30],[.865,7.85],[.988,eave]]){
    const x=t*far.length;
    far.box(m.cap,x-.23,x+.23,.08,h+.15,-.08,.16);
    batch.triangle(m.cap,far.point(x-.23,h+.15,.16),far.point(x+.23,h+.15,.16),far.point(x,h+.44,.16));
  }
}

const rim19=[[-716.58,23.50],[-719.25,29.77],[-720.78,36.36],[-721.67,43.17],[-721.56,45.93],
    [-718.65,263.68],[-718.88,264.82],[-719.63,265.79],[-720.54,266.51],[-721.60,266.98],
    [-762.06,267.47],[-763.19,267.09],[-764.13,266.21],[-764.65,265.19],[-764.89,264.06],[-768.55,73.86]];
const rim23=[[-823.74,74.90],[-825.84,265.28],[-826.22,266.55],[-827.12,267.74],[-828.28,268.47],
  [-829.65,268.88],[-870.20,268.38],[-871.18,268.23],[-872.17,267.91],[-873.05,267.35],
  [-873.80,266.57],[-874.28,265.80],[-874.65,264.92],[-874.79,263.98],[-874.77,262.74],
  [-872.26,55.12],[-873.56,52.93],[-883.38,36.25],[-889.52,25.84]];

function apron(batch,wall,shed,m,paving,rim,returnEdge,quay=rim){
  batch.floor(paving,[...rim,...returnEdge].map(xy),.05);
  // Recessed longitudinal beams and pile bents carry the concrete shed deck.
  // Keep the apron open below its edge beams so the slip is visible between piles.
  for(const [a,b] of [[1,2],[2,3],[3,4]]){
    const side=wall(xy(shed[a]),xy(shed[b]));
    side.box(m.beam,0,side.length,-1.12,.047,-.62,.03);
    side.panel(m.underDeck,0,side.length,-2.9,-.38,-3.2);
    const n=Math.ceil(side.length/4.15);
    for(let j=0;j<n;j++){
      const x=(j+.5)*side.length/n;
      side.box(m.pile,x-.25,x+.25,-2.95,-1.0,-.49,.02);
    }
  }
  quayEdge(batch,wall,m,quay);
}

function shedMaterials(solid){
  const cast=solid('#d3cfb8'),door=solid('#898a80'),plate=solid('#e6e4cc');
  cast.emissive.set('#a09e8c');cast.emissiveIntensity=.65;
  door.emissive.set('#797a73');door.emissiveIntensity=.37;
  plate.emissive.set('#bbbbad');plate.emissiveIntensity=.54;
  const m={cast,door,plate,patch:solid('#c7c5bd'),cap:solid('#c0bfae'),jamb:solid('#41453f'),
    steel:solid('#676c63'),glass:solid('#465951',.47),endDoor:solid('#767a71'),beam:solid('#665f50'),pile:solid('#5a5347'),underDeck:solid('#292e2b'),
    concreteMap:tile(new URL('./textures/pier-29-cast-concrete.webp',import.meta.url).href,.32,.32),
    doorMap:tile(new URL('./textures/pier-35-roller-steel.webp',import.meta.url).href,.27,.22),
    plateMap:tile(new URL('./textures/pier-19-steel-plates.webp',import.meta.url).href,.14,.88)};
  m.glass.emissive.set('#556361');m.glass.emissiveIntensity=.39;
  m.patch.emissive.set('#a7a59d');m.patch.emissiveIntensity=.69;
  return m;
}

// Pier 9, OSM way 25478417 behind the street bulkhead. Preserve the
// angled south shoulder and the step out to the short north wing.
export const pier9Ring=[[-450.96,17.24],[-405.83,16.79],[-410.26,27.19],
  [-410.12,31.68],[-407.39,260.46],[-442.37,259.72],[-446.10,55.63],
  [-444.76,43.68],[-450.86,43.75]];

// The upper lights sit below a broad pale lintel in the Pier 7 view.
// Keep the same sill, head and eave shadow around the inshore returns.
const pier9Lights={sill:5.10,head:5.96};

// The slip photograph shows a broad pale spandrel between the two
// rows of glass. Run the concrete above the roof membrane, turning
// the coping down on both sides. Parapet heights are estimates.
function pier9Eaves(w,cast,m,level){
  const L=w.length;
  // Set the high fascia forward of the joint below it. Fold the cap
  // down inside the parapet, above the sloping roof and lower aisles.
  w.box(m.jamb,0,L,level-.30,level-.21,-.29,-.045);
  w.box(cast,0,L,level-.21,level+.12,-.29,.075);
  w.box(m.jamb,0,L,level+.12,level+.17,-.32,.11);
  w.box(m.cap,0,L,level+.17,level+.28,-.38,.19);
  w.box(m.cap,0,L,level-.02,level+.17,-.38,-.31);
}
function pier9CastMap(top){
  const map=shedFinishMap(top+.12,[
    [0,'#797973'],[.31,'#89867e'],[.72,'#d1ccc4'],[2.1,'#f7f4ee'],
    [4.78,'#fffefa'],[4.92,'#d8d6d1'],[5,'#85878a'],[5.10,'#fafaf8'],
    [5.96,'#b2b0ac'],[6.05,'#fcfaf8'],[top-.67,'#ffffff'],[top-.30,'#a9a9a6'],
    [top-.22,'#797a78'],[top-.19,'#e8e6e1'],[top+.12,'#ccccca']]);
  // Horizontal casting lines on the Port's slip elevation. Use the
  // same course height around the higher returns. Spacing estimated.
  const ctx=map.image.getContext('2d');
  for(let y=.68;y<top-.32;y+=.39){
    const row=Math.round(map.image.height*(1-y/(top+.12)));
    ctx.fillStyle='rgba(65,59,54,.16)';
    ctx.fillRect(0,row,map.image.width,1);
    ctx.fillStyle='rgba(255,255,255,.43)';
    ctx.fillRect(0,row+1,map.image.width,1);
  }
  const falloff=ctx.createLinearGradient(0,0,0,map.image.height);
  falloff.addColorStop(0,'rgba(28,32,41,.65)');
  falloff.addColorStop(.11,'rgba(28,32,41,.04)');
  falloff.addColorStop(.81,'rgba(28,32,41,0)');
  falloff.addColorStop(1,'rgba(28,32,41,.28)');
  ctx.fillStyle=falloff;ctx.fillRect(0,0,map.image.width,map.image.height);
  return map;
}

function pier9Elevation(w,m,south){
  const cast=wallSurface(w,m.cast,m.lowMap),shutter=wallSurface(w,m.door,m.doorMap);
  const {sill,head:lintel}=pier9Lights;
  const bottom=sill-.10,top=lintel+.12,rail=(sill+lintel)/2;
  const glass=wallSurface(w,m.sash,m.ribbonMap);
  const bays=wallSurface(w,m.sash,m.bayMap);
  const count=Math.round(w.length/doorPitch),pitch=w.length/count;
  const screened=[0,2,3,6,7,9,11,12,15];
  for(let j=0;j<count;j++){
    const start=j*pitch,end=j===count-1?w.length:(j+1)*pitch,x=(start+end)/2;
    const tall=south && (j===0 || j===7);
    const half=tall?3.16:2.32,head=tall?top:4.78;
    const left=x-half,right=x+half;
    // Recess the joints between precast panels. Stop each joint at
    // the ribbon sill and carry the same module above the windows.
    const panel=(a,b,lo,hi)=>{
      const leftJoint=a>0 && a!==right;
      const rightJoint=b<w.length && b!==left;
      w.box(cast,leftJoint?a+.029:a,rightJoint?b-.029:b,lo,hi,-.29,0);
      if(leftJoint)w.panel(m.steel,a-.029,a+.029,lo,hi,-.052);
    };
    for(const [a,b] of [[start,left],[right,end]]){
      const mid=(a+b)/2;
      panel(a,mid,.28,bottom);
      panel(mid,b,.28,bottom);
    }
    if(!tall)w.box(cast,left,right,head,bottom,-.29,0);
    // Keep the concrete lintels recessed below the continuous fascia.
    panel(start,end,top,eave-.30);
    w.box(m.steel,left-.09,right+.09,head-.05,head+.10,-.30,.08);
    const glazed=south && screened.includes(j);
    if(glazed){
      // The Port's south view shows converted bays with a darker lower
      // register and divided transoms. Mullion spacing is estimated.
      const rail=head*.68;
      w.panel(bays,left,right,.28,rail,-.26);
      w.panel(bays,left,right,rail,head,-.26);
      w.box(m.steel,left,right,rail-.06,rail+.06,-.26,-.08);
      const leaves=tall?6:4;
      for(let i=1;i<leaves;i++){
        const u=left+i*(right-left)/leaves;
        w.box(m.steel,u-.045,u+.045,.28,head,-.26,-.10);
      }
    }else{
      w.panel(shutter,left,right,.28,head,-.26);
      // Carry the head shadow down onto each recessed roller door.
      w.panel(m.jamb,left,right,head-.24,head-.05,-.245);
      for(const u of [left,right])w.box(m.steel,u-.064,u+.064,.28,head,-.26,-.055);
      w.box(m.jamb,left,right,.28,.42,-.26,-.09);
    }
    const lights=(a,b,n)=>{
      const span=(b-a)/n;
      for(let k=0;k<n;k++){
        const l=a+k*span,r=l+span;
        const jamb=.39;
        w.box(cast,l,l+jamb,sill,lintel,-.29,0);
        w.box(cast,r-jamb,r,sill,lintel,-.29,0);
        w.panel(glass,l+jamb,r-jamb,sill,lintel,-.18);
        w.panel(m.steel,l+jamb,r-jamb,rail-.025,rail+.025,-.10);
        for(let h=1;h<4;h++){
          const bar=l+jamb+(span-2*jamb)*h/4;
          w.panel(m.steel,bar-.024,bar+.024,sill,lintel,-.10);
        }
      }
      // Project one continuous sill and hood. Return both to
      // the glass and stop each jamb between the two horizontal bands.
      w.box(cast,a,b,bottom,sill,-.19,.045);
      w.box(cast,a,b,lintel,top,-.19,.035);
    };
    if(tall){lights(start,left,2);lights(right,end,2);}
    else lights(start,end,6);
  }
  pier9Eaves(w,cast,m,eave);
}

// Pier 7 sightline (Mike Peel, 2015). Set the wire glass behind grouped
// steel sash. The pale hood, sill and intermediate webs turn back to
// the glazing so the reveals also read from the ends of the two slips.
function pier9Monitor(w,m,face,lo,hi){
  const groups=Math.round(w.length/doorPitch)*3,pitch=w.length/groups;
  const rail=(lo+hi)/2;
  m.monitorMap ??= shedFinishMap(hi,[
    [lo,'#203340'],[rail-.1,'#495b69'],[rail+.08,'#6a808e'],[hi-.24,'#28323b']],12,true);
  const sash=wallSurface(w,m.sash,m.monitorMap);
  const box=(mat,a,b,y,h,back,front)=>w.box(mat,a,b,y,h,
    face>0?back:-front,face>0?front:-back);
  for(let i=0;i<groups;i++){
    const a=i*pitch,b=(i+1)*pitch;
    // Break the dark band into groups between the wider truss ends.
    // The sill and head stay continuous across the joints. Keep the
    // sash inboard of the pier faces on both sides of the roof.
    const truss=i%3===0;
    const left=a+(truss?.46:.18),right=i===groups-1?b-.23:b;
    box(m.fascia,a,left,lo+.21,hi-.22,-.14,truss?.31:.18);
    w.panel(sash,left,right,lo+.21,hi-.22,-.09*face);
    box(m.sash,left,right,rail-.035,rail+.035,-.09,.042);
    for(let j=1;j<4;j++){
      const x=left+j*(right-left)/4;
      w.panel(m.sash,x-.041,x+.041,lo+.21,hi-.22,.045*face);
    }
  }
  box(m.fascia,w.length-.23,w.length,lo+.21,hi-.22,-.14,.31);
  box(m.jamb,0,w.length,lo,lo+.075,-.16,.21);
  box(m.fascia,0,w.length,lo+.075,lo+.21,-.16,.35);
  box(m.jamb,0,w.length,hi-.22,hi-.13,-.14,.32);
  box(m.fascia,0,w.length,hi-.13,hi+.075,-.27,.46);
  // Return the pale hood over the glazing and into the roof. The
  // inshore end rises with the entrance roof for the first truss bay.
  const join=doorPitch;
  const section=[[.46,hi+.04],[.54,hi+.07],[.54,hi+.18],[.40,hi+.23],[-.06,hi+.15]];
  for(let i=1;i<section.length;i++){
    const pt=(j,u)=>w.point(u,section[j][1]+.30*(1-u/join),section[j][0]*face);
    w.batch.quad(m.fascia,pt(i-1,0),pt(i-1,join),pt(i,join),pt(i,0));
  }
  // A pale folded fascia separates the shaded sash and the solar bank.
  box(m.steel,0,w.length,hi+.075,hi+.105,-.27,.42);
}

// Port district nomination §7, pp. 119, 136. Six profiled concrete piers and
// a gabled centre. Projections and the gate recess are estimates.
function profiledBayEnd(batch,w,m,section,upstand=0){
  const L=w.length,mid=L/2;
  const cast=m.endWall;
  const shoulder=section[2][0]*L;
  for(const [a,b] of [[0,shoulder],[L-shoulder,L]]){
    w.box(cast,a,b,.28,eave,-.46,0);
    w.box(m.cap,a,b,.28,.58,-.03,.10);
    w.box(m.cap,a,b,5.93,6.14,-.03,.10);
  }
  for(const [a,b] of [[shoulder,mid-3],[mid+3,L-shoulder]]){
    w.box(cast,a,b,.28,5.92,-.46,.13);
    w.box(m.cap,a,b,.28,.58,.13,.24);
  }
  w.box(cast,shoulder,L-shoulder,5.92,eave,-.46,.13);
  w.box(m.cap,shoulder,L-shoulder,5.92,6.14,.13,.24);
  w.box(m.jamb,mid-3,mid+3,5.77,5.92,-.46,.16);
  w.panel(m.endDoor,mid-3,mid+3,.28,5.77,-.42);
  // Follow each rake with a projecting cap and a recessed shadow below.
  for(const i of [1,3,4,6]){
    const [a,lo]=section[i-1],[b,hi]=section[i];
    const offset=i===3 || i===4 ? .13 : 0;
    // Turn the side parapet up the two lower rakes. Close the
    // inside faces down to the membrane behind the cap.
    const lift=offset?0:upstand,y=lo+lift,h=hi+lift;
    const at=(t,h,d)=>w.point(t*L,h,offset+d);
    batch.quad(cast,at(a,eave,0),at(b,eave,0),at(b,h,0),at(a,y,0));
    if(lift){
      batch.quad(cast,at(a,lo,-.18),at(b,hi,-.18),at(b,h,-.18),at(a,y,-.18));
      batch.quad(m.cap,at(a,y,-.18),at(b,h,-.18),at(b,h,0),at(a,y,0));
    }
    if(offset)batch.quad(m.cap,at(a,y,-offset),at(b,h,-offset),at(b,h,0),at(a,y,0));
    const run=(mat,dy,depth,width)=>beam(batch,mat,
      at(a,y+dy,depth),at(b,h+dy,depth),width);
    run(m.jamb,-.18,.015,.11);
    run(m.cap,-.035,.055,.21);
  }
  for(const sign of [-1,1]){
    for(const [t,h] of [[.014,eave+upstand],[.135,7.85+upstand],section[2]]){
      const x=mid+sign*(.5-t)*L;
      w.box(m.cap,x-.41,x+.41,.28,h+.11,-.15,.19);
      w.box(cast,x-.23,x+.23,.28,h+.11,.19,.33);
      // Solid hipped crown. Close the return seen above the lower roof.
      const peak=w.point(x,h+.48,.08);
      const rim=[[-.41,-.15],[.41,-.15],[.41,.19],[.23,.19],[.23,.33],[-.23,.33],[-.23,.19],[-.41,.19]]
        .map(([u,d])=>w.point(x+u,h+.11,d));
      for(let i=0;i<rim.length;i++)batch.triangle(m.cap,rim[i],rim[(i+1)%rim.length],peak);
    }
  }
}

// Low roof plant breaks up the south slope between the loading bays and
// the raised central glass. Fractions of the eave-to-sill run and stations
// in metres follow the aerial. Heights and plenum sections are estimates.
function pier9Plant(batch,m,a,b,c,d){
  const length=Math.hypot(b[0]-a[0],b[2]-a[2]);
  const mix=(p,q,t)=>p.map((x,i)=>x+(q[i]-x)*t);
  const at=(u,v)=>mix(mix(a,b,v/length),mix(d,c,v/length),u);
  for(const [u,v,width,run,h] of [
    [.68,3,2.4,2.1,.86],[.33,6,1.8,2.3,.58],[.48,11,1.2,3.7,.55],
    [.27,19,1.4,2.5,.62],[.49,25,2.1,2.2,.79],[.63,42,1.9,2.8,.62],
    [.49,48,1.6,2,.57],[.69,62,1.2,1.9,.51],[.32,76,1.3,1.8,.56],
    [.68,91,1.3,2.7,.59],[.59,106,1.6,2.5,.74],[.72,111,1.5,1.9,.55],
    [.45,124,1.4,2.3,.56],[.61,131,1.4,2.3,.61],[.34,139,1.3,1.9,.59]
  ]){
    const center=at(u,v),span=at(0,v),inner=at(1,v);
    const scale=Math.hypot(span[0]-inner[0],span[2]-inner[2]);
    const ring=(inset,height)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,z])=>{
      const p=at(u+x*(width/2-inset)/scale,v+z*(run/2-inset));
      if(height!==null)p[1]=center[1]+height;
      return p;
    });
    // Fold the cowls over a continuous dark intake. Larger housings
    // have pitched caps. Keep the plinth seated on the sloping sheet.
    let prev=ring(0,null);
    for(const [mat,inset,height] of [[m.jamb,.055,.13],[m.steel,.09,h*.53],
      [m.jamb,.10,h*.79],[m.cap,.025,h*.82],[m.cap,.065,h*.93]]){
      const next=ring(inset,height);
      for(let i=0;i<4;i++){
        const j=(i+1)%4;
        batch.quad(mat,prev[i],prev[j],next[j],next[i]);
      }
      prev=next;
    }
    const [l,r,s,t]=prev;
    const crest=(a,b)=>mix(a,b,.5).map((v,i)=>i===1?v+(width>1.6?.19:.07):v);
    const front=crest(l,r),back=crest(t,s);
    batch.quad(m.cap,l,front,back,t);
    batch.quad(m.cap,front,r,s,back);
    batch.triangle(m.cap,l,r,front);
    batch.triangle(m.cap,t,back,s);
  }
}

// Esri imagery shows a straight change of membrane near the outer end.
// Fit the seams to the taper of each roof plane rather than world axes.
function pier9Roof(batch,m,solid){
  // Overlapping rolls run down the pier. Stagger the end laps and
  // vary the reflectance across the sheet widths, including the pale
  // repairs at the outer end. The roof UVs below repeat every 8 m.
  const membrane=shedFinishMap(8,[[0,'#e2e1df'],[3,'#f8f8f6'],[8,'#e2e1df']],8);
  membrane.repeat.set(1,1);
  const ctx=membrane.image.getContext('2d');
  for(let j=0;j<8;j++){
    const y=16+(j*73)%224;
    ctx.fillStyle='rgba(28,34,43,.36)';
    ctx.fillRect(64*j,y,64,1);
    ctx.fillStyle='rgba(255,255,255,.62)';
    ctx.fillRect(64*j,y+1,64,1);
  }
  const finish=color=>{
    const mat=solid(color,.87);
    mat.map=membrane;
    batch.surfaceUVs ??= new Map();
    batch.surfaceUVs.set(mat,[]);
    return mat;
  };
  const pale=finish('#c5c9c4'),patch=finish('#f1f0e7'),dark=finish('#404341');
  const bank=finish('#929792');
  const zinc=finish('#717877');
  zinc.roughness=.55;
  const drain=finish('#393e3f');
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  const sheet=(mat,a,b,c,d)=>{
    const width=Math.hypot(a[0]-d[0],a[2]-d[2])/8;
    const length=Math.hypot(a[0]-b[0],a[2]-b[2])/8;
    batch.quad(mat,a,b,c,d);
    batch.surfaceUVs.get(mat).push(0,0,0,length,width,length,0,0,width,length,width,0);
  };
  m.roofPitch=(i,a,b,c,d)=>{
    // Project the eave corners onto the straight monitor sill.
    // This follows both changes of direction at each loading wing
    // without a flat triangle along the length of the shed.
    const station=(index,start,end)=>{
      const [X,Z]=xy(pier9Ring[index]);
      const dx=end[0]-start[0],dz=end[2]-start[2];
      const t=((X-start[0])*dx+(Z-start[2])*dz)/(dx*dx+dz*dz);
      return [mix(start,end,t),[X,eave,Z]];
    };
    if(i===3 || i===4){
      // Match the entrance ridge for the first truss bay, then
      // return to the normal pitch before the solar arrays.
      const length=Math.hypot(a[0]-b[0],a[2]-b[2]);
      const step=doorPitch/length;
      const pt=(t,u,h=0)=>{
        const p=mix(mix(a,b,t),mix(d,c,t),u);
        p[1]+=h+.30*Math.max(0,1-t/step);
        return p;
      };
      // A shallow folded ridge covers both roof sheets. Run separate
      // flashing down the outer lips so the sky cannot show through
      // between the raised roof and the continuous monitor glazing.
      const ridge=i===3?1:0,lip=1-ridge;
      const stops=[0,step,.824,1];
      for(let j=1;j<stops.length;j++){
        const p=stops[j-1],q=stops[j];
        const mat=j===3?(i===3?patch:pale):j===1?zinc:i===3?bank:dark;
        sheet(mat,pt(p,0),pt(q,0),pt(q,1),pt(p,1));
        const side=(material,u,h,v,y)=>batch.quad(material,pt(p,u,h),pt(q,u,h),pt(q,v,y),pt(p,v,y));
        side(m.fascia,lip,j===1?-.31:-.09,lip,.04);
        side(m.steel,lip,.04,lip+(ridge-lip)*.054,.014);
        const edge=ridge+(lip-ridge)*.044;
        side(m.steel,ridge,.084,edge,.048);
        side(m.jamb,edge,.048,edge,0);
      }
      return;
    }
    if(i===6){
      // The pale repair only wraps the inner part of the north aisle.
      const x=mix(a,b,.824),y=mix(d,c,.824);
      const l=mix(x,y,.33),r=mix(b,c,.33);
      const [p,q]=station(7,a,b),[bend,edge]=station(6,a,b);
      const u=mix(a,d,.53),v=mix(p,q,.53);
      sheet(dark,a,p,v,u);
      sheet(bank,u,v,q,d);
      sheet(dark,p,bend,edge,q);
      sheet(dark,bend,x,y,edge);
      sheet(pale,x,b,r,l);
      sheet(dark,l,r,c,y);
    }
    else{
      const l=mix(a,b,.818),r=mix(d,c,.818);
      // Keep the shallow drainage channel parallel to the eaves
      // through both changes of bearing at the south loading wing.
      pier9Plant(batch,m,a,b,c,d);
      const bays=[[d,a],station(2,d,c),station(3,d,c),[r,l],[c,b]];
      const strips=[[0,0],[.032,.08],[.055,0],[.94,0],[.97,0],[1,0]];
      const roof=(a,b,[u,h])=>{
        const v=mix(a,b,u);
        v[1]+=h;
        return v;
      };
      for(let k=1;k<bays.length;k++){
        const [p,q]=bays[k-1],[s,t]=bays[k];
        const mats=[drain,bank,k===bays.length-1?patch:pale,bank,dark];
        for(let j=1;j<strips.length;j++){
          const lo=strips[j-1],hi=strips[j];
          sheet(mats[j-1],roof(q,p,lo),roof(t,s,lo),roof(t,s,hi),roof(q,p,hi));
        }
      }
    }
  };
}

// The Port's 2024 retrofit photograph shows the taller north return with
// low horizontal lights. The short south splay has the same concrete
// finish. Sill heights and recesses are estimated from the long elevation.
function pier9Shoulder(w,m,top){
  const cast=wallSurface(w,m.cast,top===eave?m.lowMap:m.highMap);
  const glass=wallSurface(w,m.sash,m.ribbonMap);
  const n=Math.max(1,Math.round(w.length/2.9));
  const {sill,head}=pier9Lights,pitch=w.length/n;
  // Deep continuous string courses tie the splayed returns to the
  // long shed. Divide the large blind panels at the window jambs.
  w.box(m.jamb,0,w.length,.05,.45,-.32,0);
  w.box(cast,0,w.length,.45,.74,-.28,.075);
  w.box(cast,0,w.length,sill-.18,sill,-.28,.12);
  w.box(cast,0,w.length,head,head+.18,-.28,.14);
  w.box(m.jamb,0,w.length,head-.085,head,-.27,.07);
  for(const [low,high] of [[.74,sill-.18],[head+.18,top-.30]]){
    for(let j=0;j<n;j++){
      const a=j*pitch,b=(j+1)*pitch;
      w.box(cast,j?a+.028:a,j===n-1?b:b-.028,low,high,-.28,0);
      if(j)w.panel(m.steel,a-.028,a+.028,low,high,-.065);
    }
  }
  for(let j=0;j<n;j++){
    const a=j*pitch,b=a+pitch,l=a+.45,r=b-.45;
    w.box(cast,a,l,sill,head-.085,-.28,0);
    w.box(cast,r,b,sill,head-.085,-.28,0);
    w.panel(glass,l,r,sill,head-.085,-.235);
    for(let k=1;k<4;k++){
      const x=l+k*(r-l)/4;
      w.panel(m.steel,x-.03,x+.03,sill,head-.085,-.11);
    }
    w.panel(m.steel,l,r,(sill+head)/2-.025,(sill+head)/2+.025,-.10);
  }
  pier9Eaves(w,cast,m,top);
}

// The Port's district survey (section 7, pp. 135–136) pairs this shed
// with Pier 19. Widths and roof finishes follow the aerial. Heights and
// stations of the two taller gates are estimates from the Pier 7 view.
export function buildPier9Shed(batch,wall,solid){
  const m=shedMaterials(solid);
  const ring=pier9Ring.map(xy),edge=(a,b)=>wall(ring[a],ring[b]);
  m.cast.color.set('#e4e3df');
  m.cast.emissive.set('#aaa8a2');
  // The full-height converted bays catch a strip of pale sky above
  // the doors and a dark reflection of the deck at the waterline.
  m.bayMap=shedFinishMap(6.08,[[.28,'#18242b'],[.85,'#27333a'],[2.9,'#394651'],
    [3.36,'#576470'],[4.53,'#2b3540'],[4.78,'#1e2630'],[5.12,'#505c62'],[6.08,'#273239']],12,true);
  m.sash=solid('#d0cfc2');
  m.fascia=solid('#f9f7ee');
  m.fascia.emissive.set('#b4b7bc');
  m.monitor=(w,face,lo,hi)=>pier9Monitor(w,m,face,lo,hi);
  m.bayEnd=(w,section)=>profiledBayEnd(batch,w,m,section,.24);
  m.cap.color.set('#e0ded3');
  m.cap.emissive.set('#a6a297');
  m.cap.emissiveIntensity=.32;
  m.roof=solid('#cbd9ec');
  m.roof.map=tile(new URL('./textures/pier-19-roof.webp',import.meta.url).href,.095,.042);
  m.roof.userData.groundTiling=true;
  const tar=m.roof.clone();
  tar.map=tile(new URL('./textures/observatory-roof-membrane.webp',import.meta.url).href,.13,.14);
  tar.color.set('#52565d');
  pier9Roof(batch,m,solid);
  // Project the straight eaves back through the two shoulder vertices.
  const extend=(i,j,v)=>{
    const [u0,v0]=pier9Ring[i],[u1,v1]=pier9Ring[j];
    return [u0+(u1-u0)*(v-v0)/(v1-v0),v];
  };
  const near=[extend(2,4,16.86),extend(7,5,17.55)];
  const far=edge(4,5);
  m.endWall=wallSurface(far,m.cast,m.concreteMap);
  m.endDoor=wallSurface(far,m.door,m.doorMap);
  const northTop=8.34;
  // A full bay of wire glass, with light from the slip below the
  // transom and a deep reflected band under the projecting hood.
  m.ribbonMap=shedFinishMap(pier9Lights.head,[
    [5.10,'#34404a'],[5.24,'#596370'],[5.50,'#393f48'],
    [5.56,'#7c8990'],[5.78,'#485563'],[5.96,'#1d2630']],24,true);
  // Retain the fine concrete form lines between stronger structural
  // joints. Keep the reveals and the dark band just below the cap.
  m.lowMap=pier9CastMap(eave);
  m.highMap=pier9CastMap(northTop);
  pier9Elevation(edge(3,4),m,true);
  pier9Elevation(edge(5,6),m,false);
  // From across the slip the panel bank stands clear of the fascia.
  // Fit the broader, shallower monitor to the Esri roof plan and
  // the narrow strip of visible panels in the view from Pier 7.
  const half=.172,sill=8.33,head=9.58,ridge=10.36;
  const section=[[0,eave],[.5-half,sill],[.5-half,head],[.5,ridge],
    [.5+half,head],[.5+half,sill],[1,eave]];
  shedRoof(batch,wall,far,m,near,section);

  // Only the short splay needs infill. The long slope now lands
  // directly on the south wall from the first full bay to the end.
  batch.floor(m.roof,[xy(near[0]),ring[1],ring[2]],eave);
  // A shorter membrane runs across the north loading wing. Align
  // its edges with the step in the surveyed footprint.
  const inside=xy(near[1]);
  const step=wall(inside,ring[7]);
  const seam=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  const strip=tar.clone();
  strip.color.set('#98968a');
  const deck=northTop-.24;
  // The short north wing has its own two shallow falls. Continue
  // the lighter strip in the aerial up to the edge of the valley.
  const raised=([x,z],h)=>[x,h,z];
  const folds=[[0,.16],[.08,.11],[.41,0],[.45,0],[.94,.13],[1,.16]];
  for(let j=1;j<folds.length;j++){
    const pts=([t,h])=>[raised(seam(inside,ring[0],t),deck+h),raised(seam(ring[7],ring[8],t),deck+h)];
    const [a,b]=pts(folds[j-1]),[c,d]=pts(folds[j]);
    batch.quad(j<3?strip:j===3?m.jamb:tar,a,b,d,c);
  }
  step.box(m.cast,0,step.length,eave,northTop+.12,-.14,.14);
  step.box(m.jamb,0,step.length,northTop+.12,northTop+.17,-.18,.18);
  step.box(m.cap,0,step.length,northTop+.17,northTop+.28,-.22,.22);

  for(const [a,b] of [[1,2],[2,3],[6,7],[7,8],[8,0]])
    pier9Shoulder(edge(a,b),m,a>=7?northTop:eave);
  // Close the back of the existing street wings on their own skew.
  const back=wall(xy([-454.34,17.84]),xy([-405.67,16.79]));
  const rear=wallSurface(back,m.cast,m.highMap);
  back.box(rear,0,back.length,.04,8.34,-.15,.01);
  back.box(m.jamb,0,back.length,8.34,8.42,-.15,.036);
  back.box(m.cap,0,back.length,8.42,8.61,-.15,.085);

  // Two banks occupy the sunward pitch. Approximate the Port's 6,622
  // square foot solar licence with two 1.56 m rows following the taper.
  // The gap and the offshore setback come from the Esri roof plan.
  const panels=solid('#203545',.29);
  panels.metalness=.32;
  const start=wall(...near.map(xy));
  const roofPoint=(s,d,lift)=>{
    const t=d/243;
    const u=.5-s/(start.length+(far.length-start.length)*t);
    const y=ridge-(ridge-head)*(.5-u)/half+lift;
    const a=start.point(u*start.length,y,0),b=far.point(u*far.length,y,0);
    return a.map((v,i)=>v+(b[i]-v)*t);
  };
  for(const [lo,hi] of [[26,212],[217,228]]){
    const count=Math.round((hi-lo)/1.1);
    const span=(hi-lo)/count;
    for(const s of [1.21,2.85]){
      const p=(u,d)=>roofPoint(u,d,.14);
      // Continuous backing joins the panels to the two exposed fasciae.
      const l=s+1.56;
      batch.quad(m.steel,p(s,lo),p(l,lo),p(l,hi),p(s,hi));
      for(const d of [lo,hi])batch.quad(m.steel,p(s,d),p(l,d),
        roofPoint(l,d,0),roofPoint(s,d,0));
      for(const u of [s,l])batch.quad(m.jamb,p(u,lo),p(u,hi),
        roofPoint(u,hi,0),roofPoint(u,lo,0));
      for(let j=0;j<count;j++){
        const a=lo+j*span+.025,b=lo+(j+1)*span-.025;
        batch.quad(panels,roofPoint(s+.025,a,.166),roofPoint(l-.025,a,.166),
          roofPoint(l-.025,b,.166),roofPoint(s+.025,b,.166));
      }
    }
  }
  const mid=far.length/2;
  far.box(m.cap,mid-.46,mid+.46,ridge-.23,ridge+.34,-.24,.15);
  far.box(m.steel,mid-.05,mid+.05,ridge+.33,14.6,-.11,-.01);
}

// Common eave between the Pier 19 shed and the higher connecting hall.
export const pier19LinkEdge=[[-765.80,23.24],[-764.01,72.69]];

export function buildPier19Shed(batch,wall,shed,solid,concrete,join){
  const m=shedMaterials(solid);
  m.monitorFrame=m.cap;
  m.patch.color.set('#e4e3df');
  m.patch.emissive.set('#ccced0');
  m.cast.color.set('#cec9ab');
  m.cast.emissive.set('#a69e81');
  m.roof=solid('#f0ece2');
  m.roof.map=tile(new URL('./textures/pier-19-roof.webp',import.meta.url).href,.095,.042);
  m.roof.userData.groundTiling=true;
  // Continue the precast finish and water table through the splayed
  // parking-side wall, up to the back of the street pavilion.
  // Keep the cast joints and eave shade at full storey height even
  // around the oblique return. Door positions stay on 44 ft centres.
  m.wallMap=shedFinishMap(eave,[[0,'#686665'],[.35,'#babbb9'],[1.35,'#efefec'],
    [5.1,'#fcfbf7'],[6.62,'#f5f3ef'],[7.12,'#c2c1ba'],[7.34,'#72716b'],[eave,'#626466']],6);
  const splay=wall(xy(join),xy(shed[1]));
  splay.box(wallSurface(splay,m.cast,m.wallMap),0,splay.length,.055,eave,-.21,0);
  splay.box(wallSurface(splay,m.patch,m.wallMap),0,splay.length,.055,2.23,0,.012);
  splay.box(m.cap,0,splay.length,eave-.20,eave+.04,-.12,.13);
  freightSide(wall(xy(shed[1]),xy(shed[2])),m,true,[4,6,10]);
  freightSide(wall(xy(shed[3]),xy(shed[4])),m,false,[]);
  shedRoof(batch,wall,wall(xy(shed[2]),xy(shed[3])),m,[[-730.34,23.05],pier19LinkEdge[0]]);
  apron(batch,wall,shed,m,concrete,rim19,shed.slice(0,5).reverse());
}

// Share one map across walls with the same section. Each wall still
// uses its own local horizontal axis. One repeat spans a freight bay.
function shedFinishMap(height,stops,panels=0,glass=false){
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=256;
  const ctx=canvas.getContext('2d'),shade=ctx.createLinearGradient(0,256,0,0);
  for(const [y,color] of stops)shade.addColorStop(y/height,color);
  ctx.fillStyle=shade;ctx.fillRect(0,0,512,256);
  // The link has actual cast joints. Only bake seams on the long runs.
  if(!glass){
    const grain=document.createElement('canvas');
    grain.width=grain.height=32;
    const noise=grain.getContext('2d');
    for(let i=0;i<1024;i++){
      noise.fillStyle=Math.sin(i*i+3*i)>0?'#252a31':'#ffffff';
      noise.fillRect(i%32,i>>5,1,1);
    }
    ctx.globalAlpha=.037;
    ctx.drawImage(grain,0,0,512,256);
    ctx.fillStyle=ctx.createPattern(grain,'repeat');ctx.fillRect(0,0,512,256);
    ctx.globalAlpha=1;
  }
  for(let i=0;i<panels;i++){
    const pitch=512/panels,x=pitch*i;
    ctx.fillStyle=['#2028330a','#ffffff09','#20283304','#ffffff12','#20283311'][i%5];
    ctx.fillRect(x,0,pitch,256);
    ctx.fillStyle='#1d29344d';ctx.fillRect(x,0,1,256);
    ctx.fillStyle='#ffffff46';ctx.fillRect(x+1,0,1,256);
  }
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=THREE.RepeatWrapping;
  map.repeat.set(1/doorPitch,1/height);
  map.anisotropy=4;
  return map;
}

function shedFinish(w,base,height,stops,panels=0,glass=false){
  return wallSurface(w,base,shedFinishMap(height,stops,panels,glass));
}

// Register apron pours, track bed and shade to the two surveyed
// elevations. The faces converge slightly, so each uses its own axis.
const railSpine23=[[-867.35,31],[-867.40,47],[-866.06,68],[-869.48,262]];

function apronFinish23(mat,south,north){
  const axes=w=>new THREE.Vector4(...w.origin,w.tx,w.tz);
  mat.onBeforeCompile=shader=>{
    const [a,b]=railSpine23.slice(-2).map(xy);
    const axis=new THREE.Vector2(b[0]-a[0],b[1]-a[1]).normalize();
    shader.uniforms.trackAxis={value:new THREE.Vector4(...a,axis.x,axis.y)};
    shader.uniforms.southWall={value:axes(south)};
    shader.uniforms.northWall={value:axes(north)};
    shader.uniforms.wallLengths={value:new THREE.Vector2(south.length,north.length)};
    shader.vertexShader='varying vec2 quayPoint;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`
        #include <begin_vertex>
        quayPoint=position.xz;
      `);
    shader.fragmentShader=`
      varying vec2 quayPoint;
      uniform vec4 southWall,northWall,trackAxis;
      uniform vec2 wallLengths;
      vec2 wharfLocal(vec4 axis){
        vec2 p=quayPoint-axis.xy;
        return vec2(dot(p,axis.zw),dot(p,vec2(-axis.w,axis.z)));
      }
    `+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 n=wharfLocal(northWall),s=wharfLocal(southWall);
      bool north=n.y>s.y;
      vec2 q=north ? n : vec2(wallLengths.x-s.x,s.y);
      float lengthToEnd=(north ? wallLengths.y : wallLengths.x)-q.x;
      float run=smoothstep(-1.,0.,q.x)*smoothstep(-.3,1.2,lengthToEnd)*smoothstep(-.2,0.,q.y);
      float edge=max(q.y,0.);
      float shade=exp(-edge*(north ? .57 : 1.62));
      vec2 grid=vec2(q.x+.4,edge)/vec2(${doorPitch/3},2.25);
      vec2 aa=max(vec2(.001),fwidth(grid));
      vec2 joint=abs(fract(grid+.5)-.5);
      vec2 lines=(1.-smoothstep(vec2(0.),aa+.008,joint))*.008/(aa+.008);
      float bed=1.-smoothstep(.8,1.27,abs(wharfLocal(trackAxis).y));
      bed*=smoothstep(2.,5.,q.x)*(1.-smoothstep(192.,198.,q.x));
      float apron=1.-.34*max(lines.x,lines.y)-.21*bed;
      outgoingLight*=mix(vec3(1.),apron*mix(vec3(1.),vec3(.34,.4,.47),shade),run);
      #include <opaque_fragment>
    `);
  };
}

// In the Coit view the light outer piles continue nearly to deck
// level. Set the deeper transverse bents behind them so the shadow
// below the apron is visible between the round sections. The outer
// row and both wales stay inside the surveyed rim, even at the bend.
function wharf23(batch,m,solid){
  const timber=solid('#d7cbb6'),edge=solid('#d4c7ac'),wale=solid('#73634e');
  const map=shedFinishMap(2.8,[[0,'#373b3a'],[.72,'#494744'],[.94,'#847d70'],
    [1.49,'#e6dfd4'],[2.27,'#fffdf6'],[2.65,'#999086'],[2.8,'#544f4a']]);
  map.offset.y=1;
  timber.userData.wallTiling=true;
  timber.map=timber.emissiveMap=map;
  timber.emissive.set('#635e51');
  edge.emissive.set('#524d43');
  return {
    pitch:doorPitch/6,
    section:[[0,.05,edge],[0,-.13,edge],[.05,-.18,edge],[.50,-.18,m.beam],
      [.50,-.35,wale],[.36,-.35,wale],[.36,-.53,m.jamb],[.57,-.53,m.underDeck],
      [.57,-.92,wale],[.36,-.92,wale],[.36,-1.12,m.jamb],[.62,-1.12,m.underDeck],
      [.62,-.69,m.underDeck],[2.7,-.69,m.underDeck],[2.7,-2.9]],
    bent(w,u){
      const [x,,z]=w.point(u,0,-.235);
      turned(batch,timber,x,z,[[-2.8,.184],[-.15,.205]],8);
      w.box(m.beam,u-.32,u+.32,-.93,-.54,-2.68,-.52);
      w.box(m.pile,u-.21,u+.21,-2.86,-.90,-2.38,-1.94);
    }
  };
}

// The terrace view shows a pale continuous deck on a dark, closely
// spaced line of piles. Section depths and the second bent are estimates.
// Recess the shaded underside inside the existing quay polygon.
function quayEdge(batch,wall,m,rim){
  // Sweep the layered edge through the short facets at the head and
  // the splayed corner opposite the café, sharing one mitre per bend.
  const path=rim.map(xy);
  const axes=path.slice(1).map((p,i)=>new THREE.Vector2(p[0]-path[i][0],p[1]-path[i][1]).normalize());
  const section=m.wharf?.section ?? [[0,.05,m.cap],[0,-.22,m.cap],[.06,-.22,m.beam],[.06,-.39,m.jamb],
    [.01,-.39,m.beam],[.01,-.64,m.jamb],[.5,-.64,m.underDeck],[.5,-.42,m.underDeck],
    [2.7,-.42,m.underDeck],[2.7,-2.9]];
  // Carry one pitch around the whole edge. Several corner facets
  // are shorter than half a bay and would lose their supports otherwise.
  // Estimate six bents per shutter pitch in the Coit view at 23.
  // Keep the Port survey spacing of five at 19.
  const pitch=m.wharf?.pitch ?? doorPitch/5;
  let last,station=pitch/2;
  for(const [i,[x,z]] of path.entries()){
    const prev=axes[i-1]??axes[0],next=axes[i]??prev;
    const axis=next.clone().add(prev).multiplyScalar(1/(1+prev.dot(next)));
    const ring=section.map(([d,h])=>[x+d*axis.y,h,z-d*axis.x]);
    if(last)for(let j=1;j<ring.length;j++){
      batch.quad(section[j-1][2],last[j-1],last[j],ring[j],ring[j-1]);
    }
    last=ring;
    if(!i)continue;
    const w=wall(path[i-1],path[i]);
    for(;station<w.length;station+=pitch){
      const u=THREE.MathUtils.clamp(station,.42,w.length-.42);
      if(m.wharf){
        m.wharf.bent(w,u);
        continue;
      }
      w.box(m.beam,u-.42,u+.42,-.91,-.58,-2.68,-.08);
      w.box(m.pile,u-.26,u+.26,-2.86,-.88,-.64,-.12);
      w.box(m.pile,u-.22,u+.22,-2.86,-.88,-2.38,-1.94);
    }
    station-=w.length;
  }
}

// Same jamb stations for the hall and its flared driveway. Local x
// increases towards Pier 23 from the south end of the connecting hall.
export function pier23LoadingSpan(link){
  return [link.length-14.2,link.length-3.4];
}

// The 1961 freight link has a shallow street roof in front of a higher
// hall. Fit the door and roof step to the 2017 Coit Tower photograph
// and the 2019 Greenwich stop view. Depths behind the opening are estimates.
function freightLink23(w,m,solid,shed){
  const L=w.length,[a,b]=pier23LoadingSpan(w),head=7.08;
  const wall=shedFinish(w,solid('#eeeef0'),head,[
    [0,'#a4a099'],[.55,'#dedbd6'],[1.6,'#f6f5f2'],[6.05,'#fffefa'],
    [6.55,'#e0deda'],[6.87,'#b0afab'],[head,'#777674']]);
  // Align the underside shade with the cornice at the street.
  const reveal=solid('#96928c');
  const trim=solid('#e4e3df'),joint=solid('#858589');
  const dark=solid('#222629'),frame=solid('#51555a');
  const roof=m.returnRoof;
  // The original bulkhead bay remains visible within the loading hall.
  // Face the promenade in negative depth, reserving the entire sidewalk.
  // Split the panels at the service door so its return is recessed too.
  const doorLeft=a-4.56,doorRight=a-3.43;
  for(const [x,y] of [[0,doorLeft],[doorRight,a],[b,L]]){
    w.box(m.cap,x,y,.046,.36,-.044,.28);
    w.box(reveal,x,y,.36,head,0,.48);
    const panels=Math.ceil((y-x)/2.82);
    for(let i=0;i<panels;i++){
      const l=x+i*(y-x)/panels,r=x+(i+1)*(y-x)/panels;
      w.box(wall,l+.018,r-.018,.36,head,-.068,.015);
    }
  }
  w.box(wall,doorLeft,doorRight,2.58,head,-.068,.48);
  w.box(frame,doorLeft,doorRight,.055,2.58,.054,.24);
  w.panel(dark,doorLeft+.08,doorRight-.08,.11,2.49,.048);
  // Match the shadow cast by the continuous cornice on the Greenwich side.
  w.box(reveal,0,L,head,7.54,-.09,.48);
  w.box(frame,0,L,7.39,7.56,-.17,-.07);
  // Carry the projecting cornice back into the scored front wall
  // with a sloping underside over the full width of the opening.
  w.batch.quad(reveal,w.point(0,7.54,-.185),w.point(L,7.54,-.185),
    w.point(L,7.68,-.38),w.point(0,7.68,-.38));
  w.box(joint,0,L,head,head+.095,-.16,-.085);
  // The pale returns frame the dark freight opening independently of
  // the thinner wall panels. Keep the steel just inside the jambs.
  for(const [l,r] of [[a-.64,a],[b,b+.64]]){
    w.box(trim,l,r,.055,head,-.15,.48);
    w.box(m.cap,l,r,.055,.58,-.18,.48);
  }
  w.box(joint,0,L,7.54,7.68,-.185,.48);
  w.box(trim,0,L,7.68,8.08,-.38,.24);
  w.box(trim,0,L,8.04,8.13,-.43,.24);
  w.box(trim,0,L,8.13,8.55,-.045,.35);
  w.box(trim,0,L,8.51,8.67,-.15,.41);
  w.box(roof,0,L,7.64,8.06,.34,10.76);
  // Wrap the raised roof to the angled back wall of the mapped link.
  // The shared hall reaches the white shed in the aerial. Its estimated
  // roof step lies behind the lower cornice, independent of the tile seam.
  const ring=[pier19LinkEdge[1],shed[0],shed[1],[-827.63,23.27],shed[11],pier19LinkEdge[0]].map(xy);
  // The aerial shows a pale, broad replacement membrane. Run the
  // seams across the link, fading the narrow laps at viewing distance.
  const deck=roof.clone();
  deck.color.set('#e1e1d8');
  deck.onBeforeCompile=shader=>{
    shader.uniforms.linkAxes={value:new THREE.Vector4(...w.origin,w.tx,w.tz)};
    shader.vertexShader='uniform vec4 linkAxes; varying vec2 linkRoof;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`
        #include <begin_vertex>
        vec2 dp=position.xz-linkAxes.xy;
        linkRoof=vec2(dot(dp,linkAxes.zw),dot(dp,vec2(-linkAxes.w,linkAxes.z)));
      `);
    shader.fragmentShader='varying vec2 linkRoof;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        float strip=linkRoof.x/1.56;
        float aa=max(.002,fwidth(strip));
        float lap=abs(fract(strip+.5)-.5);
        float joint=.018/(.018+aa)*(1.-smoothstep(0.,aa+.018,lap));
        float edge=min(linkRoof.y-10.32,59.97-linkRoof.y);
        float shade=.36*exp(-max(0.,edge)*2.);
        outgoingLight*=1.-shade+(.034*sin(4.37*floor(strip))-.34*joint)*(1.-smoothstep(.18,.65,aa));
        #include <opaque_fragment>
      `);
  };
  w.batch.floor(deck,ring,9.73);
  const cladding=shedFinishMap(2.18,[[0,'#7a8085'],[.18,'#c4c8c9'],
    [1.27,'#f9faf9'],[1.82,'#d1d4d4'],[2.12,'#6c7478']],10);
  cladding.offset.y=-7.55/2.18;
  const skin=wallSurface(w,solid('#c7c9c8'),cladding);
  for(let i=0;i<ring.length;i++){
    const p=ring[i],q=ring[(i+1)%ring.length];
    const edge=(t,h)=>[p[0]+t*(q[0]-p[0]),h,p[1]+t*(q[1]-p[1])];
    w.batch.quad(skin,edge(0,7.55),edge(1,7.55),edge(1,9.73),edge(0,9.73));
    const n=Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])/2.6);
    for(let k=0;k<n;k++)beam(w.batch,frame,edge(k/n,7.59),edge(k/n,9.72),.065);
    beam(w.batch,dark,edge(0,9.49),edge(1,9.49),.13);
    beam(w.batch,trim,edge(0,9.69),edge(1,9.69),.28);
  }

  // The driveway is scenery behind the walk boundary. Concrete meets
  // the promenade at grade and falls into shade through the opening.
  const depth=16.5;
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=512;
  const ctx=canvas.getContext('2d');
  const falloff=ctx.createLinearGradient(0,512,0,0);
  for(const [t,c] of [[0,'#aaa69e'],[.08,'#77756f'],[.27,'#3e4142'],[1,'#191e20']])
    falloff.addColorStop(t,c);
  ctx.fillStyle=falloff;ctx.fillRect(0,0,512,512);
  for(const x of [103,225,287,409]){
    const track=ctx.createLinearGradient(x-14,0,x+14,0);
    track.addColorStop(0,'#18151200');track.addColorStop(.5,'#1815123b');track.addColorStop(1,'#18151200');
    ctx.fillStyle=track;ctx.fillRect(x-14,0,28,512);
  }
  ctx.fillStyle='rgba(18,16,15,.46)';
  for(let i=1;i<4;i++)ctx.fillRect(128*i,0,1,512);
  for(let i=1;i<6;i++)ctx.fillRect(0,512*i/6,512,1.5);
  const mat=solid('#ffffff'),map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  const [x,,z]=w.point(a,0,0),span=b-a;
  map.matrixAutoUpdate=false;
  map.matrix.set(w.tx/span,-w.tz/span,(-x*w.tx-z*w.tz)/span,
    -w.tz/depth,-w.tx/depth,(x*w.tz-z*w.tx)/depth,0,0,1);
  mat.map=map;mat.userData.groundTiling=true;
  w.batch.quad(mat,w.point(a-.05,.054,-.04),w.point(b+.05,.054,-.04),
    w.point(b+.05,.054,depth),w.point(a-.05,.054,depth));
  // The opening looks into a shaded steel-framed aisle. The truss pitch
  // and high lights beyond the first frame are estimates. Depth increases
  // inward here, opposite to the bulkhead vault's wall coordinates.
  const lining=vaultLining(w,-depth,[[0,'#bdbab4'],[.065,'#76777a'],
    [.30,'#393d43'],[.68,'#252831'],[1,'#181b1f']]);
  const daylight=solid('#79858e');
  daylight.emissive.set('#64727c');daylight.emissiveIntensity=.55;
  // Set the infill behind the frame line, with a raised concrete
  // plinth and a clerestory over each span. Only the opening is clear
  // in the station view. The aisle depth and lighting are estimates.
  const frames=[1.05,5.9,10.75,15.6];
  const lintel=solid('#373d41');
  for(const [u,sign] of [[a,1],[b,-1]]){
    const side=(mat,y,h,near,far,offset,thickness)=>{
      const x=u+sign*offset;
      w.box(mat,x-thickness/2,x+thickness/2,y,h,near,far);
    };
    side(lining,.05,head,.04,depth,-.27,.12);
    side(lining,.05,.91,.04,depth,-.06,.41);
    side(frame,.91,1.02,.04,depth,-.04,.46);
    side(frame,.05,head,.025,.23,-.08,.49);
    side(dark,.05,head,.23,frames[0],-.09,.32);
    side(dark,.05,head,frames.at(-1),depth,-.09,.32);
    side(lintel,5.50,5.76,frames[0],depth,0,.56);
    for(let i=1;i<frames.length;i++){
      const from=frames[i-1]+.22,to=frames[i];
      for(let k=0;k<6;k++){
        const x=from+k*(to-from)/6;
        side(daylight,5.76,6.53,x+.045,x+(to-from)/6-.045,-.17,.055);
      }
      side(dark,6.53,head,from,to,-.06,.30);
    }
    for(const d of frames){
      side(lining,.05,1.24,d-.10,d+.32,.05,.66);
      side(frame,1.24,head,d,d+.22,0,.56);
    }
  }
  w.box(dark,a,b,.05,head,depth-.04,depth);
  // Return the door guides under a deep head instead of leaving
  // a flat end wall at the vanishing point.
  const backDoor=roller23(w.batch,m.door,m.rollerMap,.18);
  backDoor(w,a+.45,b-.45,.07,5.08,depth-.06);
  for(const x of [a+.39,b-.39])
    w.box(lintel,x-.12,x+.12,.055,5.24,depth-.40,depth-.04);
  w.box(lintel,a+.26,b-.26,5.06,5.34,depth-.51,depth-.04);
  for(let j=0;j<12;j++){
    const u=a+.36+j*.84;
    w.panel(daylight,u,u+.76,5.41,6.18,depth-.11);
  }
  w.box(dark,a,b,head,head+.16,.4,depth);
  w.box(frame,a,b,head-.19,head,.025,.47);
  for(const d of frames){
    const steel=d<2?frame:dark;
    for(const u of [a+.28,b-.28])w.box(steel,u-.07,u+.07,1.24,head,d-.035,d+.255);
    w.box(steel,a,b,5.93,6.07,d,d+.17);
    w.box(steel,a,b,6.91,head,d,d+.17);
    for(let j=0;j<10;j++){
      const x=a+j*span/10;
      beam(w.batch,steel,w.point(x,j%2?6.94:6,d+.08),
        w.point(x+span/10,j%2?6:6.94,d+.08),.066);
    }
  }
}

// One texture across the full face of each rolled curtain. Keep the
// hood shadow, jamb occlusion and bottom rail registered to each opening
// even where a tall bay was converted to high lights above a short door.
function rollerMap23(){
  const map=shedFinishMap(1,[[0,'#545b62'],[.045,'#a3aaae'],[.21,'#dae0df'],
    [.72,'#c1c8cb'],[.88,'#acb6bc'],[.965,'#7b8791'],[1,'#343e48']]);
  map.repeat.set(1,1);
  const ctx=map.image.getContext('2d');
  for(let y=2;y<256;y+=4){
    ctx.fillStyle='#1a243144';ctx.fillRect(0,y,512,1);
    ctx.fillStyle='#ffffff44';ctx.fillRect(0,y+1,512,1);
  }
  const sides=ctx.createLinearGradient(0,0,512,0);
  for(const [t,a] of [[0,.66],[.028,.24],[.12,0],[.88,0],[.972,.24],[1,.66]])
    sides.addColorStop(t,'rgba(20,27,36,'+a+')');
  ctx.fillStyle=sides;ctx.fillRect(0,0,512,256);
  return map;
}

function roller23(batch,base,map,brightness=1){
  const mat=base.clone();
  mat.map=mat.emissiveMap=map;
  mat.color.set('#a9b4b9').multiplyScalar(brightness);
  mat.emissiveIntensity=.25*brightness;
  const uv=[];
  batch.surfaceUVs ??= new Map();
  batch.surfaceUVs.set(mat,uv);
  return (w,l,r,bottom,top,d)=>{
    w.panel(mat,l,r,bottom,top,d);
    uv.push(0,0,1,0,1,1,0,0,1,1,0,1);
  };
}

// Port district survey §7 pp.119–120. Each bay is built around its
// opening. The high sashes sit inside the precast skin, including the
// short runs either side of the four enlarged doors in the terrace view.
function freightWall23(w,m,cast,south=false){
  const plate=south ? shedFinish(w,m.cap,eave,[
    [0,'#a0a5a7'],[5.22,'#959da4'],[5.46,'#c2c9cb'],[6.25,'#b8bec2'],[6.45,'#61676a']],6) : null;
  const count=Math.round(w.length/doorPitch);
  const lights=(a,b,n,covered)=>{
    const pitch=(b-a)/n;
    for(let j=0;j<n;j++){
      const x=a+j*pitch,l=x+.20,r=x+pitch-.20;
      w.box(cast,x,l,5.22,6.45,-.28,0);
      w.box(cast,r,x+pitch,5.22,6.45,-.28,0);
      if(covered){
        w.box(plate,l,r,5.22,6.45,-.16,-.07);
        continue;
      }
      w.panel(m.sash,l,r,5.22,6.45,-.25);
      w.box(m.jamb,l,r,6.31,6.45,-.26,0);
      for(let k=1;k<4;k++){
        const bar=l+k*(r-l)/4;
        w.panel(m.steel,bar-.026,bar+.026,5.22,6.31,-.095);
      }
      w.panel(m.steel,l,r,5.73,5.79,-.09);
    }
    w.box(m.jamb,a,b,4.99,5.10,-.02,.07);
    w.box(m.cap,a,b,5.09,5.23,-.27,.18);
  };
  // The four high doors rise into the concrete band above the sash.
  // Leave the continuous lintel intact above the taller guide boxes.
  const lintel=south ? 6.45 : 6.98;
  w.box(cast,0,w.length,lintel,eave,-.28,0);
  // Return the pale roof edge over a recessed fascia. The shadow
  // under this fold continues above the four taller openings.
  w.box(m.jamb,0,w.length,eave-.34,eave-.13,-.05,.09);
  w.box(m.cap,0,w.length,eave-.18,eave+.06,-.28,.26);
  w.box(m.cap,0,w.length,eave+.06,eave+.15,-.36,.16);
  w.box(m.cap,0,.65,eave+.15,eave+.28,-.30,.10);
  w.box(m.cap,w.length-.65,w.length,eave+.15,eave+.28,-.30,.10);
  for(let i=0;i<count;i++){
    // Count from the bay end on both faces. The south run starts at
    // the connector. Most of its upper lights have been plated over.
    const x=south?w.length-6.3-(count-1-i)*doorPitch:6.3+i*doorPitch;
    const edge=i?x-doorPitch/2:0,covered=south && i>=3;
    const end=i===count-1?w.length:x+doorPitch/2;
    const enlarged=(south?[3,6,10]:[4,7,10,13]).includes(i);
    // Tall conversions in the terrace photograph are narrower
    // than the broad modern gates on the adjoining pier.
    const half=enlarged?2.82:2.32,head=enlarged?lintel:4.78;
    const left=x-half,right=x+half;
    if(!south){
      const spans=enlarged?[[edge,left],[right,end]]:[[edge,end]];
      for(const [a,b] of spans)w.box(cast,a,b,6.45,lintel,-.28,0);
    }
    for(const [a,b] of [[edge,left],[right,end]]){
      w.box(cast,a,b,.05,5.22,-.28,0);
      w.box(m.steel,a,b,.06,.35,-.03,.045);
      if(enlarged)lights(a,b,2,covered);
    }
    if(!enlarged){
      w.box(cast,left,right,head,5.22,-.28,0);
      lights(edge,end,6,covered);
    }
    // The principal joints sit between the openings. Keep the
    // bearing behind the sill, with a shallow offset at the plinth.
    if(i){
      w.box(m.jamb,edge-.185,edge+.185,.35,5.09,-.02,.018);
      w.box(cast,edge-.13,edge+.13,.35,5.09,.015,.082);
    }
    // Keep the 20 cm shutter recess and tie the projecting head and
    // steel guides back to the inside face of the precast shell.
    const raised=south && i===6;
    if(!raised)w.panel(m.jamb,left,right,.06,head,-.268);
    // Recess the curtain under a projecting steel housing. Wrap the
    // jambs to the leading edge so the opening reads along the slip.
    const nose=enlarged ? .54 : .36;
    w.box(m.jamb,left,right,head-.21,head,-.268,nose-.08);
    w.box(m.cap,left-.24,right+.24,head,head+.18,-.02,nose);
    w.box(m.steel,left-.24,right+.24,head-.12,head,-.01,nose);
    // Sloped housing over the steel curtain, with a dark underside.
    const hood=(u,h,d)=>w.point(u,head+h,d);
    const crest=enlarged ? .34 : .27;
    for(const u of [left-.24,right+.24])
      w.batch.triangle(m.steel,hood(u,.18,0),hood(u,crest,0),hood(u,.18,nose));
    w.batch.quad(m.cap,hood(left-.24,crest,0),hood(right+.24,crest,0),
      hood(right+.24,.18,nose),hood(left-.24,.18,nose));
    w.box(m.beam,left,right,.05,.20,-.25,.015);
    // Taper the concrete throat from the apron into the shutter.
    const sill=(u,d,h)=>w.point(u,h,d);
    w.batch.quad(m.cap,sill(left,0,.20),sill(right,0,.20),
      sill(right,.68,.051),sill(left,.68,.051));
    for(const u of [left,right])w.batch.triangle(m.beam,sill(u,0,.20),
      sill(u,.68,.051),sill(u,0,.051));
    // The Coit Tower view shows a partly raised shutter midway down
    // the south elevation. The depth of the shaded reveal is estimated.
    if(raised){
      w.box(m.jamb,left,right,.05,head,-1.55,-1.49);
      w.panel(m.underDeck,left+.13,right-.13,1.43,head,-1.47);
      w.box(m.steel,left+.13,right-.13,1.31,1.43,-1.5,-1.39);
      w.box(m.beam,left,right,.05,.16,-1.50,-.24);
      w.box(m.jamb,left,right,head-.29,head,-1.5,-.25);
      for(const u of [left,right])w.box(m.steel,u-.12,u+.12,.05,head,-1.50,-.25);
      m.roller(w,left+.09,right-.09,3.22,head-.21,-.20);
      w.box(m.steel,left,right,3.09,3.23,-.32,-.10);
    }else if(south)m.roller(w,left+.09,right-.09,.20,head-.21,-.20);
    else northDoor23(w,m,left,right,head,enlarged,i);
    for(const u of [left,right]){
      w.box(m.jamb,u-.13,u+.13,.05,head,-.268,.05);
      const depth=enlarged ? .33 : .19;
      w.box(m.steel,u-.085,u+.085,.05,head,-.03,depth);
      w.box(m.cap,u-.135,u+.135,.05,head-.12,depth-.025,depth+.05);
    }
  }
}

function northDoor23(w,m,left,right,head,enlarged,index){
  let top=head-.21;
  if(enlarged && index>=10){
    w.panel(m.sash,left+.19,right-.19,3.52,top,-.20);
    for(let j=1;j<5;j++){
      const x=left+j*(right-left)/5;
      w.panel(m.steel,x-.035,x+.035,3.52,top,-.158);
    }
    w.panel(m.steel,left+.18,right-.18,4.87,4.94,-.158);
    top=3.36;
  }else if(index===14){
    w.panel(m.jamb,left+.14,right-.14,.12,3.49,-.13);
    const pitch=(right-left-.40)/4;
    for(let j=0;j<4;j++){
      const a=left+.2+pitch*j;
      w.panel(m.sash,a,a+pitch-.085,.29,3.27,-.09);
    }
    w.panel(m.cap,left+.13,right-.13,3.32,3.49,-.085);
    m.roller(w,left+.09,right-.09,3.49,top,-.20);
    return;
  }
  m.roller(w,left+.09,right-.09,.20,top,-.20);
}

const returnHeight23=9.34;

// Continue the scored concrete shell around the staggered café-side
// shoulder. The high steel sashes are visible above the café from Coit
// Tower. Window pitch and the position of the infilled leaves are estimates.
function inshore23(batch,wall,shed,m,foot,corner){
  // Flat return joining the monitor above the low street parapet.
  // The 2017 aerial shows its end wall above the sloping side aisle.
  const top=returnHeight23;
  const roof=[shed[6],shed[7],shed[8],foot,corner];
  batch.floor(m.returnRoof,roof.map(xy),top);
  for(const i of [2,3,4]){
    const edge=wall(xy(roof[i]),xy(roof[(i+1)%roof.length]));
    edge.box(m.cap,0,edge.length,7.52,top,-.16,0);
    edge.box(m.steel,0,edge.length,top-.1,top+.05,-.18,.08);
  }
  for(const i of [4,5,6,7,8]){
    const w=wall(xy(shed[i]),xy(shed[i+1])),L=w.length;
    const high=i===6||i===7;
    const cast=wallSurface(w,m.cast,high?m.highMap:m.northCast.map);
    const n=Math.floor(L/2.46);
    const height=high?top:eave;
    const sill=height-2.27,head=height-1.25;
    w.box(cast,0,L,.05,sill,-.29,0);
    w.box(cast,0,L,head,height,-.29,0);
    w.box(m.jamb,0,L,height-.30,height-.17,-.03,.05);
    w.box(m.cap,0,L,height-.17,height+.06,-.24,.19);
    w.box(m.steel,0,L,.05,.36,-.04,.032);
    w.box(m.cap,0,L,.36,.54,-.04,.11);
    // Turn the sill and recessed joints around the stepped shore end.
    w.box(m.jamb,0,L,sill-.21,sill-.08,-.04,.04);
    w.box(m.cap,0,L,sill-.09,sill,-.16,.18);
    for(let j=3;j<n;j+=3){
      const x=j*L/n;
      w.box(m.cap,x-.15,x+.15,.05,height-.30,-.035,.185);
    }
    for(let j=0;j<n;j++){
      const a=j*L/n,b=(j+1)*L/n;
      w.box(cast,a,a+.44,sill,head,-.29,0);
      w.box(cast,b-.44,b,sill,head,-.29,0);
      w.panel(m.sash,a+.44,b-.44,sill,head,-.15);
      w.box(m.cap,a+.38,b-.38,sill-.06,sill+.02,-.18,.075);
      for(let k=1;k<4;k++){
        const x=a+.44+k*(b-a-.88)/4;
        w.panel(m.steel,x-.027,x+.027,sill+.01,head,-.08);
      }
      w.panel(m.steel,a+.44,b-.44,sill+.48,sill+.53,-.074);
    }
  }
  // The wharf continues through the narrow passage alongside the café.
  // Join the existing apron edge, leaving the water outside it untouched.
  batch.floor(m.paving,[[-873.21,13.91],[-868.80,13.15],shed[10],shed[8],
    rim23.at(-1),[-889.52,22.90],[-873.62,22.90]].map(xy),.05);
  // Port survey §7, p.119: the north rail spur is flush with the deck.
  // Its offset from the shed and the position of the turn are estimates.
  for(const offset of [-.718,.718]){
    const path=railSpine23.map(([u,v])=>xy([u+offset,v]));
    batch.strip(m.jamb,path,.145,.056);
    batch.strip(m.cap,path,.067,.063);
  }
}

// Close the water side of the connector down to its mapped quay edge.
// Panel pitch, sill depth and pile spacing are estimates. The upper metal
// band and roof belong to freightLink23. Both aprons end at this slip.
function linkApron23(batch,wall,shed,m){
  // Follow both segments of the connecting hall. The slip wall is
  // solid, so its formwork continues through the shed's window datum.
  const cast=shedFinishMap(eave,[[0,'#555754'],[.52,'#a3a5a2'],[1.74,'#edeeea'],
    [5.7,'#f7f7f1'],[6.86,'#c6c6bf'],[7.32,'#767872'],[eave,'#555653']],6);
  const rear=[pier19LinkEdge[1],shed[0],shed[1]];
  for(let i=1;i<rear.length;i++){
    const w=wall(xy(rear[i-1]),xy(rear[i])),L=w.length;
    const skin=wallSurface(w,m.cast,cast),n=Math.round(L/doorPitch);
    w.box(skin,0,L,.05,eave,-.29,0);
    w.box(m.steel,0,L,.05,.51,-.12,.06);
    w.box(m.cap,0,L,.51,.62,-.12,.12);
    w.box(m.jamb,0,L,eave-.39,eave-.22,-.12,.08);
    w.box(m.cap,0,L,eave-.24,eave+.06,-.18,.19);
    for(let j=0;j<n;j++){
      const x=j*L/n;
      w.box(m.cap,x,x+.30,.05,eave-.24,-.04,.19);
    }
  }
  // Carry the same rim around the re-entrant corner in quayEdge.
  batch.floor(m.paving,[...rear,rim23[0],rim19.at(-1)].map(xy),.05);
}

// Port survey §7, pp. 119–120. The bay end has six peaked piers
// and a projecting gabled pavilion below the monitor. Estimate the
// setbacks from the Coit view, keeping the outermost face on the apron.
function bayPavilion23(w,m,section){
  const L=w.length,mid=L/2,shoulder=section[2][0]*L;
  const cast=wallSurface(w,m.cast,shedFinishMap(10.6,[
    [0,'#565957'],[.66,'#b9bcb7'],[1.6,'#eeeae1'],[5.32,'#fffdf6'],
    [5.95,'#8b918f'],[6.29,'#d9d6cd'],[6.52,'#fcfbf3'],[7.4,'#deded5'],
    [8.25,'#eeeae3'],[9.33,'#c4c5be'],[10.6,'#91928e']],5));
  const face=wallSurface(w,m.cap,m.concreteMap);
  const left=mid-3,right=mid+3,head=5.86;
  const spans=[[0,shoulder,0],[shoulder,L-shoulder,.51],[L-shoulder,L,0]];
  for(const [a,b,d] of spans){
    // Break the entire central wall for the door, including the base.
    const fields=d ? [[a,left],[right,b]] : [[a,b]];
    for(const [l,r] of fields){
      w.box(cast,l,r,.05,head,-.46,d);
      w.box(m.steel,l,r,.05,.42,-.04,d+.07);
      w.box(face,l,r,.42,.67,-.04,d+.13);
    }
    w.box(cast,a,b,head,eave,-.46,d);
    w.box(m.jamb,a,b,head,6.02,d-.07,d+.08);
    w.box(face,a,b,6.02,6.29,d-.04,d+.22);
  }
  // Return each rake to the membrane. Fold the coping around the
  // top and project its nose beyond a recessed horizontal shadow.
  const rake=(i,d,rise)=>{
    const [a,y]=section[i-1],[b,h]=section[i];
    const at=(t,height,depth)=>w.point(t*L,height,depth);
    const fold=(mat,p,q)=>{
      const edge=(t,z,[dy,offset])=>at(t,z+rise+dy,d+offset);
      w.batch.quad(mat,edge(a,y,p),edge(b,h,p),edge(b,h,q),edge(a,y,q));
    };
    w.batch.quad(cast,at(a,eave,d),at(b,eave,d),at(b,h+rise-.32,d),at(a,y+rise-.32,d));
    fold(m.jamb,[-.32,0],[-.20,.08]);
    fold(face,[-.20,.08],[-.14,.24]);
    fold(m.cap,[-.14,.24],[0,.24]);
    fold(m.cap,[0,.24],[0,-d-.24]);
    fold(cast,[0,-d-.24],[-rise,-d-.24]);
  };
  rake(1,0,.40);
  rake(3,.51,.49);
  rake(4,.51,.49);
  rake(6,0,.40);
  // The intermediate piers follow the actual low pitch. The inner
  // pair closes the step from the lean-to roof to the high gable.
  for(const sign of [-1,1]){
    for(const a of [.49,4.74,shoulder]){
      const x=mid+sign*(mid-a),inner=a===shoulder;
      const h=inner ? section[2][1]+.49 : eave+(section[1][1]-eave)*a/shoulder+.40;
      const depth=inner ? .51 : 0;
      const foot=inner ? .64 : .49;
      w.box(face,x-foot,x+foot,.05,h+.08,-.38,depth+.28);
      w.box(cast,x-foot+.13,x+foot-.13,.05,h+.08,depth+.26,depth+.47);
      w.box(m.cap,x-.19,x+.19,.05,h+.08,depth+.46,depth+.54);
      w.box(face,x-foot,x+foot,.05,1.01,depth+.27,depth+.55);
      const peak=w.point(x,h+.52,depth+.13);
      const rim=[[-foot,-.38],[foot,-.38],[foot,depth+.28],[foot-.13,depth+.28],
        [foot-.13,depth+.47],[.19,depth+.47],[.19,depth+.54],[-.19,depth+.54],
        [-.19,depth+.47],[.13-foot,depth+.47],[.13-foot,depth+.28],[-foot,depth+.28]]
        .map(([u,d])=>w.point(x+u,h+.08,d));
      rim.forEach((p,j)=>w.batch.triangle(m.cap,p,rim[(j+1)%rim.length],peak));
    }
  }
  // Deep loading throat with a rolled curtain behind the concrete cheeks.
  w.box(m.jamb,left,right,.05,head,-.54,-.48);
  w.box(m.steel,left,right,5.47,head,-.47,.64);
  w.box(m.jamb,left,right,5.38,5.47,-.47,.58);
  for(const x of [left,right]){
    w.box(m.steel,x-.13,x+.13,.05,head,-.47,.56);
    w.box(face,x-.20,x+.20,.05,head,.54,.69);
  }
  m.roller(w,left+.12,right-.12,.19,5.38,-.32);
  w.box(m.beam,left,right,.05,.19,-.47,.54);
  const toe=(x,d,h)=>w.point(x,h,d);
  w.batch.quad(m.cap,toe(left,.54,.19),toe(right,.54,.19),toe(right,1.21,.051),toe(left,1.21,.051));
  for(const x of [left,right])
    w.batch.triangle(m.beam,toe(x,.54,.19),toe(x,1.21,.051),toe(x,.54,.051));
}

// The north wall is visible from the café terrace. Section 7 of the Port
// nomination records four enlarged openings here and three on the south.
// Their stations and heights are estimated from the café and Coit Tower views.
export function buildPier23Shed(batch,wall,shed,solid,front){
  const m=shedMaterials(solid);
  m.door.color.set('#798189');
  m.door.emissive.set('#647586');
  m.glass.color.set('#384d61');
  m.cast.color.set('#c0c2bc');
  m.cast.emissive.set('#a9afae');
  m.cap.color.set('#b7b6a9');
  m.glass.emissive.set('#607c93');
  m.cast.emissiveIntensity=.40;
  m.beam.color.set('#79776d');
  m.pile.color.set('#4b4c4d');
  m.wharf=wharf23(batch,m,solid);
  m.underDeck.color.set('#232a32');
  m.underDeck.emissive.set('#131c24');
  const near=[[-827.63,23.27],[-860.58,23.55]];
  // The shoulder lies outside the orthophoto on the long roof.
  m.returnRoof=solid('#c3bfb6');
  m.returnRoof.map=tile(new URL('./textures/observatory-roof-membrane.webp',import.meta.url).href,.088,.088);
  m.returnRoof.userData.groundTiling=true;
  // The light membrane in the aerial continues across the connector.
  // Use the same surface on all four pitches, without baked roof shadows.
  m.roof=m.returnRoof.clone();
  m.roof.color.set('#e3e2db');
  const far=wall(xy(shed[2]),xy(shed[3]));
  const south=wall(xy(shed[1]),xy(shed[2]));
  const north=wall(xy(shed[3]),xy(shed[4]));
  const castMap=h=>shedFinishMap(h,[
    [0,'#52575c'],[.46,'#93989c'],[1.8,'#e0e3e5'],[h-2.91,'#ffffff'],
    [h-2.43,'#a9b0b6'],[h-2.29,'#e0e1de'],[h-1.1,'#f6f4ef'],
    [h-.7,'#d6d7d7'],[h-.32,'#767a80']],6);
  const concrete=(w,h)=>wallSurface(w,m.cast,castMap(h));
  m.northCast=concrete(north,eave);
  m.highMap=castMap(returnHeight23);
  m.sash=shedFinish(north,solid('#adbccc',.32),returnHeight23,[
    [0,'#2d3e4d'],[2.3,'#62809c'],[3.5,'#1d3043'],[5.23,'#34475c'],
    [5.78,'#709ac0'],[6.18,'#87acc8'],[6.4,'#293748'],
    [7.08,'#40566c'],[7.8,'#87acc8'],[8.1,'#253547'],[returnHeight23,'#566d83']],24,true);
  m.rollerMap=rollerMap23();
  m.roller=roller23(batch,m.door,m.rollerMap);
  freightWall23(north,m,m.northCast);
  freightWall23(south,m,concrete(south,eave),true);
  m.bayEnd=(w,section)=>bayPavilion23(w,m,section);
  // The aerial puts the monitor at about one third of the span.
  // Intersect its north edge with the staggered return so the end
  // wall, rake and corner share a single vertex as the shed widens.
  const mix=(a,b,t)=>a.map((x,i)=>x+t*(b[i]-x));
  const offset=.33;
  const foot=mix(...near,1-offset),tip=mix(shed[2],shed[3],1-offset);
  const corner=mix(foot,tip,(shed[6][1]-foot[1])/(tip[1]-foot[1]));
  // The Coit Tower view shows a narrow glazed strip with a pale continuous cap
  // and closely spaced vertical lights. Recess the sash behind the curb
  // and stop at the raised return on the north side of the hall.
  const clerestory=shedFinishMap(1,[[0,'#1f2a30'],[.32,'#54636c'],
    [.74,'#485760'],[.93,'#252f34'],[1,'#182229']],30,true);
  const roofGlass=solid('#a5bac2',.38);
  roofGlass.emissive.set('#70848d');roofGlass.emissiveIntensity=.36;
  m.monitor=(w,face,lo,hi)=>{
    const start=face<0 ? Math.hypot(corner[0]-foot[0],corner[1]-foot[1]) : 0;
    const bays=Math.round((w.length-start)/doorPitch);
    const step=(w.length-start)/(3*bays);
    const map=clerestory.clone();
    map.repeat.set(1/(3*step),1/(hi-lo));
    map.offset.set(-(w.origin[0]*w.tx+w.origin[1]*w.tz+start)/(3*step),-lo/(hi-lo));
    w.panel(wallSurface(w,roofGlass,map),start,w.length,lo,hi,-.065*face);
    w.box(m.jamb,start,w.length,lo,lo+.13,-.19,.19);
    w.box(m.cap,start,w.length,lo+.1,lo+.17,-.21,.21);
    w.box(m.jamb,start,w.length,hi-.20,hi,-.21,.21);
    w.box(m.cap,start,w.length,hi-.09,hi+.11,-.37,.37);
    for(let i=0;i<3*bays;i++){
      const x=start+i*step;
      w.box(i%3?m.steel:m.cap,x,x+(i%3 ? .09 : .18),lo+.16,hi-.18,-.12,.12);
      for(let j=1;j<10;j++){
        const u=x+j*step/10;
        w.panel(m.cap,u,u+.047,lo+.16,hi-.18,.029*face);
      }
    }
  };
  // Stop the north roof plane at the dogleg. The former full rectangle
  // projected past the angled wall and left a floating wedge over the dock.
  // Keep the newer pale membrane in the overhead image. Seams and
  // darker flashed edges follow the actual taper of each roof plane.
  const felt=m.roof.clone();
  felt.color.set('#bec1bd');
  const joint=m.roof.clone();
  joint.color.set('#a5acae');
  // The Coit photograph shows transverse fields of replaced felt.
  // Keep their contrast low on the newer light roof. Phase them from
  // the bay end so the two low aisles align despite the north dogleg.
  const courses=['#cecfc9','#e3e2db','#dbd8ce','#d5d6d2'].map(color=>{
    if(color==='#e3e2db')return m.roof;
    const mat=m.roof.clone();
    mat.color.set(color);
    return mat;
  });
  const pattern=[0,3,3,2,1,3,2,2,3,1,1,2,3,0,3,2,2,3,1];
  const sheets=(a,b,c,d,n)=>{
    const length=Math.hypot(b[0]-a[0],b[2]-a[2]);
    const cuts=[0,.028];
    for(let j=1;j<n;j++)cuts.push(j/n-.003,j/n+.003);
    cuts.push(.972,1);
    for(let j=1;j<cuts.length;j++){
      const u=cuts[j-1],v=cuts[j];
      const p=mix(a,d,u),q=mix(b,c,u),r=mix(b,c,v),s=mix(a,d,v);
      if(j%2 || n===4){
        batch.quad(j===1||j===cuts.length-1 ? felt : j%2 ? joint : m.roof,p,q,r,s);
        continue;
      }
      for(let k=0;k*doorPitch<length;k++){
        const t=k*doorPitch/length,next=Math.min(1,(k+1)*doorPitch/length);
        const mat=courses[pattern[k%pattern.length]];
        batch.quad(mat,mix(q,p,t),mix(q,p,next),mix(r,s,next),mix(r,s,t));
      }
    }
  };
  m.roofPitch=(i,a,b,c,d)=>{
    if(i!==6){
      sheets(a,b,c,d,i===1 ? 8 : 4);
      if(i===3)beam(batch,m.cap,d,c,.19);
      return;
    }
    const edge=j=>{const [x,z]=xy(shed[j]);return [x,eave,z];};
    const [x,z]=xy(corner);
    const shoulder=[x,a[1],z];
    sheets(shoulder,b,c,edge(4),8);
    batch.quad(m.roof,shoulder,edge(4),edge(5),edge(6));
  };
  const section=[[0,eave],[offset,8.12],[offset,9.30],[.5,9.79],
    [1-offset,9.30],[1-offset,8.12],[1,eave]];
  shedRoof(batch,wall,far,m,near,section);
  // Circular penetrations on the Esri aerial at roughly 40 m intervals.
  // The low vent profiles and heights above the membrane are estimates.
  const start=mix(...near,.5),end=mix(shed[2],shed[3],.5);
  for(const v of [31,41,82,122,162,202,242]){
    const [x,z]=xy(mix(start,end,(v-start[1])/(end[1]-start[1])));
    turned(batch,m.steel,x,z,[[9.70,.69],[9.86,.69],[9.90,.49],[10.22,.49]],12);
    turned(batch,m.roof,x,z,[[10.21,.63],[10.34,.63],[10.44,.01]],12);
  }
  m.paving=solid('#bbb9b4');
  m.paving.map=tile(new URL('./textures/transit-concrete.webp',import.meta.url).href,.16,.16);
  m.paving.userData.groundTiling=true;
  apronFinish23(m.paving,south,north);
  freightLink23(front,m,solid,shed);
  inshore23(batch,wall,shed,m,foot,corner);
  linkApron23(batch,wall,shed,m);
  apron(batch,wall,shed,m,m.paving,rim23,shed.slice(1,9).reverse(),[rim19.at(-1),...rim23]);
}
