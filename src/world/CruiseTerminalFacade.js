// South end of Pier 27, from the Port's Cruise Terminal Plaza photo and the
// SF Public Works terminal gallery. OSM 262476981 supplies the footprint.
// The western colonnade setback, door reveals, curtain-wall bays and roof profiles are estimates.
import * as THREE from 'three';
import plan from './CruisePlazaPlan.json';
import {pierPoint as xy} from './PierOne.js';
import {registrationDoor, registrationZone, allowRegistration, buildRegistration} from './CruiseTerminalLobby.js';
import {allowPassengerWalk,buildPassengerWalk,passengerZone,passengerSlot,pickupAsphalt,serviceFace,
  westFront,canopyCrest,canopyLift,canopyPanels,pitchedCanopy,canopyGLSL} from './CruisePassengerWalk.js';
import {allowWaitingCourt,buildWaitingCourt,waitingCourtZone} from './CruiseWaitingCourt.js';
import {allowParkingWalk,buildParkingWalk,parkingWalkZone} from './CruiseParkingWalk.js';
import {buildTerminalQuay} from './CruiseTerminalQuay.js';
import {RoomReflectionProbe} from './RoomReflectionProbe.js';
import {facadeLettering} from './FacadeLettering.js';
import {allowFootprint} from './WalkableFootprint.js';

const shell=plan.terminal;
const origin=shell[0], length=Math.hypot(shell[1][0]-origin[0],shell[1][1]-origin[1]);
const along=[(shell[1][0]-origin[0])/length,(shell[1][1]-origin[1])/length];
const across=[along[1],-along[0]];
function site(x,d){
  return [origin[0]+x*across[0]+d*along[0],origin[1]+x*across[1]+d*along[1]];
}
const glassLine=3.05,westDepth=length,posts=[.7,7.9,15.1,22.3,27.3];
// The Public Works lawn views show eight front lights. Two are
// closed doors above a clear landing beside the registration arcade.
const stairBay=(15-glassLine)/8, stairFace=.25;
const flowerBed={minX:glassLine+3*stairBay,maxX:14.25,near:-2.15,far:-.79};
const arcade=[[-.82,-1.4],[glassLine,-1.4],[glassLine,westDepth],[-.82,westDepth]].map(([x,d])=>site(x,d));
export function terminalZone(u,v,plazaZone){
  const x=(u-origin[0])*across[0]+(v-origin[1])*across[1];
  const d=(u-origin[0])*along[0]+(v-origin[1])*along[1];
  return registrationZone(x,d) || passengerZone(x,d) || waitingCourtZone(x,d) || parkingWalkZone(x,d) || (x>=-.90 && x<=glassLine && d>=-1.5 && d<=westDepth ? plazaZone : null);
}
export function allowTerminalArcade(extend,colliders){
  allowFootprint(arcade.map(xy),extend,.17,.35);
  function obstacle(x,d,r,name){
    const [cx,cz]=xy(site(x,d));colliders.push({name,minX:cx-r,maxX:cx+r,minZ:cz-r,maxZ:cz+r});
  }
  allowParkingWalk(extend,(x,d)=>xy(site(x,d)),obstacle);
  allowWaitingCourt(extend,(x,d)=>xy(site(x,d)),obstacle);
  allowPassengerWalk(extend,(x,d)=>xy(site(x,d)),obstacle);
  allowRegistration(extend,(x,d)=>xy(site(x,d)),obstacle);
  // Beyond the planted bed, the last four metres of the low screen
  // project over the plaza polygon. Keep the walk around its end clear.
  for(let i=0;i<=9;i++){
    const x=14.23+.43*i;
    // The full-depth return starts beyond the registration wall.
    // Keep the rear boxes out of the aisle along the stair glass.
    obstacle(x,-.25,.285,'Terminal screen');
    if(x>15.08)for(const d of [.18,.61])obstacle(x,d,.285,'Terminal screen');
  }
  // The landing replaces the west end of the bed. Keep the closed
  // glazing solid on both sides without extending into registration.
  for(let i=0;i<=20;i++){
    const x=glassLine+.12+i*(8.1-glassLine-.24)/20;
    obstacle(x,stairFace-.025,.135,'Terminal stair glazing');
  }
  for(const d of posts)obstacle(.13,d,.19,'Terminal canopy column');
  for(let x=flowerBed.minX+.32;x<flowerBed.maxX;x+=.52)
    for(const d of [-1.74,-1.19])obstacle(x,d,.36,'Pier 27 flax bed');
}

// The Port's lawn view shows the two overhangs cutting across the glass.
// Use the terminal axes for the shade so it stays put as the camera moves.
// Fade the tint on the inside to keep the registration sightline clear.
function shadeCurtainWall(glass,frame){
  const probe=glass.onBeforeCompile;
  glass.customProgramCacheKey=()=>'pier27-plaza-glass';
  glass.onBeforeCompile=shader=>{
    probe(shader);
    shader.uniforms.hallRoof={value:new THREE.Vector3(hallLeft+.18,hallRight-.18,hallFront-edgeInset)};
    shader.uniforms.terminalAxis={value:new THREE.Vector4(...frame.origin,frame.tx,frame.tz)};
    shader.fragmentShader=canopyGLSL+'uniform vec3 hallRoof; uniform vec4 terminalAxis;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        vec2 delta=vRoomWorld.xz-terminalAxis.xy;
        float x=dot(delta,terminalAxis.zw);
        float d=dot(delta,vec2(terminalAxis.w,-terminalAxis.z));
        float h=vRoomWorld.y;
        bool stair=x<16.;
        float head=stair ? 11.56+canopyLift(vec2(x,d)) : 13.86;
        float soffit=smoothstep(head-2.85,head-.12,h);
        // The deep arcade shades most of the stair glass even at its
        // outer corner. The higher hall admits a wider wedge of sun.
        float sun=1.-smoothstep(-.18,.18,x-(stair?-1.25:19.1)-(head-h)*(stair ? .94 : ${hallSunSlope}));
        float front=1.-smoothstep(1.1,2.8,d);
        float shade=max(soffit,front*(1.-sun));
        // The projecting caps cut dark diagonal bands across both
        // plaza elevations. Keep the west arcade and inner face clear.
        float plazaFace=front*abs(dot(surfaceNormal.xz,vec2(terminalAxis.w,-terminalAxis.z)));
        outgoingLight*=mix(vec3(.79,1.04,1.),vec3(.16,.34,.39),shade);
        if(gl_FrontFacing) {
          // Viewed across the lawn, the roof masks the reflected sky.
          // The stair reads as shaded green glass. Across the upper hall
          // the glazing lightens towards the transmitted quay daylight.
          float exposed=1.-shade;
          float pane=fract((x-(stair ? 3.05 : 19.1))/(stair ? ${stairBay} : 19.9/16.));
          float bow=(pane-.5)*.025;
          float horizon=smoothstep(.02,.16,eyeRay.y+bow);
          vec3 sky=mix(vec3(.007,.018,.021),vec3(.027,.068,.085),horizon);
          vec3 underEave=outgoingLight*vec3(.16,.24,.21)+sky*.11;
          vec3 reflection=mix(underEave,outgoingLight*vec3(.58,.85,.72)+sky,exposed);
          outgoingLight=mix(outgoingLight,reflection,plazaFace);
          float frontAlpha=mix(.85,.66,exposed);
          if(stair){
            // The fence approach sees the open side of the arcade in
            // the lower glass, below the reflection of the west eave.
            float eastView=smoothstep(-.14,.18,-dot(eyeRay.xz,terminalAxis.zw));
            // Across the lawn the lobby mirrors the pale apron below
            // a dark reflection of the low eave. Keep the stair visible
            // through the shaded corner as the player comes closer.
            float across=dot(eyeRay.xz,terminalAxis.zw);
            float lawn=smoothstep(.28,.54,across);
            // The lawn mirrors the bright forecourt at grazing angles.
            // Head on, the shaded stair remains visible behind the glass.
            float apronView=max(lawn,eastView);
            float light=(1.-smoothstep(7.4,10.25,h+bow*15.))*apronView;
            float door=1.-smoothstep(3.74,3.98,h);
            vec3 apron=mix(vec3(.115,.241,.25),vec3(.128,.21,.22),lawn);
            outgoingLight+=plazaFace*light*apron*(1.-.68*door);
            frontAlpha=mix(.39,.84,smoothstep(3.85,10.7,h));
            frontAlpha=mix(frontAlpha,.61,light*(1.-door));
            float shelter=shade*(1.-apronView)*smoothstep(2.4,5.2,h);
            outgoingLight*=1.-.48*shelter;
            // Near-normal views transmit the landing and stair. Keep the
            // mirrored apron on oblique views and the dark roof at the head.
            float clearView=(1.-apronView)*(1.-smoothstep(7.,10.8,h));
            frontAlpha=mix(frontAlpha,.87,shelter)*(1.-.31*clearView);
          }else{
            // The high roof cuts off the reflected sky. Trace to its
            // outer edge so the dark band rises as the viewer steps back.
            vec3 ray=reflect(eyeRay,surfaceNormal);
            // Intersect the reflected ray with the pitched lining.
            float forward=dot(ray.xz,vec2(terminalAxis.w,-terminalAxis.z));
            float travel=max(0.,${hallSoffit}-h)/max(.001,ray.y+${hallPitch}*forward);
            vec2 hit=vec2(x,d)+travel*vec2(dot(ray.xz,terminalAxis.zw),
                dot(ray.xz,vec2(terminalAxis.w,-terminalAxis.z)));
            // Only the actual roof occludes the sky. Expose daylight
            // past the ends, especially over the recessed connector.
            float rim=min(hit.x-hallRoof.x,hallRoof.y-hit.x);
            float overhang=smoothstep(-.20,.20,min(rim,hit.y+hallRoof.z))*step(.001,ray.y);
            // The upper lights mirror deep blue sky in the fence view.
            // Looking along the lawn, daylight from the quay breaks
            // through the darker panes between the structural blades.
            float across=dot(eyeRay.xz,terminalAxis.zw);
            // The fence view catches a broad pale reflection on the low
            // lights. Across the grass the same panes transmit the quay
            // windows and steel frame right down to the floor.
            float lawn=smoothstep(.02,.46,across);
            // Only rays that clear the back wall can see daylight
            // through the side glazing. Leave the fins in silhouette.
            float sideRun=(39.-x)/max(.001,across);
            float depth=d+sideRun*dot(eyeRay.xz,vec2(terminalAxis.w,-terminalAxis.z));
            float endLight=smoothstep(.02,.21,across)*(1.-smoothstep(15.,21.5,depth))
                          *(1.-smoothstep(12.7,13.68,h+eyeRay.y*sideRun));
            float base=1.-smoothstep(8.20,8.28,h);
            // The lower band continues across the taller lights in
            // the oblique Public Works view. Blend at the head of the
            // projected apron to keep the reflection moving at walking height.
            float oblique=smoothstep(.45,.68,across);
            float highWash=oblique*(1.-smoothstep(9.7,12.4,h+bow*18.))*(.87+bow*6.);
            float wash=max(highWash,base*(1.-smoothstep(-.09,.34,across)))
                      *(1.-smoothstep(.28,.66,eyeRay.y));
            float daylight=(1.-overhang)*horizon;
            vec3 blue=vec3(.025,.063,.127)*daylight*(1.-.86*lawn+bow*4.);
            vec3 faceLight=mix(outgoingLight*.32+blue,vec3(.004,.009,.018),overhang*.78);
            faceLight+=vec3(.008,.024,.014)*lawn;
            faceLight=mix(faceLight,vec3(.18,.28,.30),wash*.82);
            // Continue the diagonal edge of the eave across the full
            // glass height, even where it crosses a transom.
            vec3 litGlass=mix(vec3(.069,.136,.125),vec3(.22,.34,.34),wash);
            faceLight=mix(faceLight,litGlass,.86*sun);
            // Retain depth through the shaded curtain wall. The deeper
            // fins interrupt the view through to the sunlit berth.
            float web=1.-smoothstep(.01,.14,min(pane,1.-pane));
            float film=mix(.75,.79,lawn)+.08*overhang-.38*endLight;
            faceLight*=1.-.19*web*(1.-smoothstep(.10,.52,fwidth(pane)));
            faceLight*=.80+.20*smoothstep(6.43,7.35,h);
            faceLight*=1.-.54*lawn*(1.-wash)*(1.-sun);
            float header=smoothstep(11.05,13.63,h);
            film=mix(film,.96,header);
            faceLight*=1.-.55*header;
            outgoingLight=mix(outgoingLight,faceLight,plazaFace);
            frontAlpha=mix(film,.85,wash);
          }
          diffuseColor.a=mix(diffuseColor.a,frontAlpha,plazaFace);
          diffuseColor.a=min(.97,diffuseColor.a*(1.+.26*grazing*grazing));
          if(stair && d>.5){
            // The plaza panorama is outside the colonnade. Trace the
            // reflection back to the underside of the two canopy runs.
            vec3 bounce=reflect(eyeRay,surfaceNormal);
            vec2 slope=vec2(dot(bounce.xz,terminalAxis.zw),
                            dot(bounce.xz,vec2(terminalAxis.w,-terminalAxis.z)));
            vec2 hit=vec2(x,d)+slope*(11.56-h)/max(.001,bounce.y);
            hit+=slope*canopyLift(hit)/max(.001,bounce.y);
            float cover=smoothstep(-1.25,-1.08,hit.x)*step(.001,bounce.y)
                       *step(-1.87,hit.y)*step(hit.y,117.55);
            float beam=hit.y<28.3 ? abs(mod(hit.y+1.62+1.24,2.48)-1.24)
                                  : abs(mod(hit.y-28.8+1.5,3.)-1.5);
            float strip=1.-smoothstep(.06,.14,beam);
            vec3 soffitColor=mix(vec3(.014,.032,.039),vec3(.066,.111,.119),strip);
            float reveal=smoothstep(3.2,${passengerSlot.inner},x);
            outgoingLight=mix(outgoingLight,soffitColor,cover*.79);
            // Blue sky just below the reflected eave and deeper green
            // at the sheltered return, as in the Public Works view.
            float skyBand=smoothstep(.0,.18,bounce.y)*(1.-cover);
            outgoingLight+=vec3(.033,.11,.15)*skyBand;
            outgoingLight*=mix(vec3(.88,1.09,1.),vec3(.42,.73,.57),reveal);
            // The west panes catch the bright pickup court below the
            // reflected canopy. Keep the short north return clear so
            // the stair and gallery remain visible from the arcade.
            float west=abs(dot(surfaceNormal.xz,terminalAxis.zw));
            float openSky=west*(1.-cover)*smoothstep(1.3,3.3,h);
            // The arcade reads as green glass beneath a dark roof.
            // Keep the lower wall translucent around the open doorway.
            outgoingLight*=mix(vec3(1.),vec3(.44,.69,.61),west);
            outgoingLight+=vec3(.065,.103,.094)*openSky;
            float lobby=west*(1.-smoothstep(6.8,10.9,h))*(1.-smoothstep(.24,.92,grazing));
            diffuseColor.a=mix(diffuseColor.a,mix(.41,.67,west),cover*.82);
            diffuseColor.a*=1.-.35*lobby;
            outgoingLight*=1.-.32*lobby;
            // The short return faces down the drive. It reflects green
            // glass and the bright strip of sky below the canopy, with
            // the gallery and doors still visible through the reflection.
            float endPane=(1.-west)*smoothstep(28.8,29.1,d);
            if(endPane>.5){
              // Project the adjoining silver wall into the glass. Its
              // reflection narrows as the viewer moves toward the drive.
              float run=(${passengerSlot.inner}-x)/max(.001,slope.x);
              float wallD=d+run*slope.y;
              float wallH=h+run*bounce.y;
              float wall=step(.001,slope.x)*smoothstep(1.1,1.3,wallH)
                        *(1.-smoothstep(10.6,11.56,wallH))
                        *(1.-smoothstep(41.,43.8,wallD));
              // The eave and columns shade the reflected wall as well
              // as the real one. Fade the narrow shadows at grazing angles.
              float post=abs(mod(wallD-.31*(${passengerSlot.inner}-.15)-28.8+3.,6.)-3.);
              float aa=clamp(fwidth(wallD),.015,1.);
              float sun=(1.-smoothstep(5.7,7.4,wallH))*smoothstep(30.6,31.1,wallD)
                       *smoothstep(.14,.23+aa,post);
              float ribs=cos((wallH-1.11)*89.76)*(1.-smoothstep(.014,.058,fwidth(wallH)));
              vec3 silver=mix(vec3(.024,.064,.06),vec3(.23,.36,.31),sun)*(1.+.16*ribs);
              // Daylight from the open drive crosses the outer pane
              // below the deep shadow of the canopy and gallery.
              float skyGap=(1.-cover)*smoothstep(2.4,4.,h)*(1.-reveal);
              float side=(1.-smoothstep(3.4,5.3,x))*smoothstep(3.7,4.5,h)
                        *(1.-smoothstep(5.6,6.4,h));
              vec3 tint=mix(vec3(.005,.038,.024),vec3(.048,.21,.31),max(side,skyGap));
              outgoingLight=mix(outgoingLight*.33+tint,silver,wall*.69);
              diffuseColor.a=.39+.32*cover+.07*wall;
            }
          }
        }
        #include <opaque_fragment>
      `);
  };
}

// The quay elevation reflects the dark underside of the canopy above
// a band of bay light. Reflect the sightline onto the actual roof plane
// so the band shifts in height when walking past the plaza corner.
function shadeQuay(glass,frame,roofEdgeX){
  const probe=glass.onBeforeCompile;
  glass.customProgramCacheKey=()=>'pier27-quay-glass';
  glass.onBeforeCompile=shader=>{
    probe(shader);
    shader.uniforms.quayAxis={value:new THREE.Vector4(...frame.origin,frame.tx,frame.tz)};
    shader.uniforms.quayEdge={value:roofEdgeX};
    shader.fragmentShader='uniform vec4 quayAxis; uniform float quayEdge;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        vec2 delta=vRoomWorld.xz-quayAxis.xy;
        float x=dot(delta,quayAxis.zw);
        float d=dot(delta,vec2(quayAxis.w,-quayAxis.z));
        if(x>38.35 && d<132. && gl_FrontFacing){
          vec3 bounce=reflect(eyeRay,surfaceNormal);
          vec2 slope=vec2(dot(bounce.xz,quayAxis.zw),dot(bounce.xz,vec2(quayAxis.w,-quayAxis.z)));
          vec2 hit=vec2(x,d)+slope*(${hallSoffit}-vRoomWorld.y)/max(.001,bounce.y);
          float cover=(1.-smoothstep(quayEdge-.18,quayEdge+.18,hit.x))
                     *smoothstep(-${hallFront},-${hallFront-.3},hit.y)*(1.-smoothstep(${hallBack-.30},${hallBack},hit.y))*step(.001,bounce.y);
          // Each structural run starts a fresh row of panes. Reflect the
          // bay below the eave and the dark roof between transverse webs.
          float bay=d<21.5 ? (d-.44)*12./21.06 : (d-21.5)*65./109.94;
          float bow=.03*(fract(bay)-.5);
          float sky=smoothstep(-.035,.16,bounce.y+bow);
          vec3 water=mix(vec3(.023,.066,.089),vec3(.116,.24,.31),sky);
          float web=abs(fract((hit.y-21.5)*65./(109.94*3.)+.5)-.5);
          float corner=abs(fract((hit.y-.44)*4./21.06+.5)-.5);
          float beam=1.-smoothstep(.012,.038,hit.y<21.5 ? corner : web);
          vec3 soffit=vec3(.009,.021,.032)+vec3(.044,.054,.059)*beam;
          outgoingLight=mix(.19*outgoingLight+water,soffit,cover);
          diffuseColor.a=mix(.43,.84,max(cover,grazing*grazing));
        }else if(!gl_FrontFacing){
          // The open first structural bay transmits daylight into the
          // hall. Keep the far glazing luminous behind the front sheet.
          float bounce=smoothstep(6.4,9.,vRoomWorld.y)*(1.-smoothstep(11.4,13.66,vRoomWorld.y));
          outgoingLight=outgoingLight*.56+vec3(.085,.245,.31)*(.50+.50*bounce);
          diffuseColor.a=.65;
        }
        #include <opaque_fragment>
      `);
  };
}

function glassWall(w, materials, {sill, head, pitch, rows, baseLight, bays}) {
  const {glass,seal,clamp} = materials;
  const count = bays ?? Math.ceil(w.length/pitch);
  const bay = w.length/count;
  const first = sill+(baseLight ?? (head-sill)/rows);
  const rise = rows>1 ? (head-first)/(rows-1) : 0;
  w.panel(glass,0,w.length,sill,head);
  for (let i=0; i<=count; i++) {
    const x = i*bay;
    w.box(seal,x-.023,x+.023,sill,head,-.096,.024);
    // Laminated blades set behind the point fixings. Stop at the
    // door heads so the entrance and the open leaves stay clear.
    if (materials.blade && i>0 && i<count) {
      const foot=Math.max(sill,3.78);
      w.box(materials.blade,x-.034,x+.034,foot,head,-.58,-.12);
      w.box(materials.edge,x-.042,x+.042,foot,head,-.60,-.55);
    } else if (i%2===0 && i>0 && i<count) {
      w.box(clamp,x-.027,x+.027,sill,head,-.18,-.097);
    }
  }
  for (let j=1; j<rows; j++) {
    const y = first+rise*(j-1);
    w.box(seal,0,w.length,y-.023,y+.023,-.086,.025);
    for (let i=1; i<count; i++) {
      const x = i*bay;
      w.box(clamp,x-.056,x+.056,y-.052,y+.052,.025,.069);
    }
  }
}

// Public Works' view down the colonnade shows glass wrapping the short
// return. These doors are closed. The open pair at registration stays
// separate, with its existing floor and collision geometry.
function registrationCorner(local,frame,deck,materials,metal,shade) {
  const {seal,clamp,glass}=materials;
  const corner=canopyCrest;
  const sill=deck+.05,head=11.53,doorTop=sill+(head-sill)/4;
  function portal(w,count){
    const L=w.length;
    glassWall(w,materials,{sill:doorTop,head,pitch:L/count+.01,rows:6});
    w.box(shade,-.07,L+.07,doorTop-.1,doorTop+.12,-.14,.15);
    w.box(metal,-.08,L+.08,doorTop+.04,doorTop+.12,-.15,.16);
    for(const u of [0,L])w.box(shade,u-.067,u+.067,sill,doorTop,-.12,.13);
    for(let i=0;i<count;i++){
      const a=i*L/count,b=(i+1)*L/count;
      w.panel(glass,a,b,sill+.14,doorTop-.1,-.046);
      for(const x of [a,b-.045])w.box(seal,x,x+.045,sill,doorTop-.1,-.086,.018);
      w.box(clamp,a,b,sill,sill+.15,-.07,.018);
      w.box(metal,a,b,sill+.96,sill+.998,-.072,-.048);
    }
  }
  const front=(a,b)=>local(glassLine,b,glassLine,a);
  const {start,end:doorEnd}=registrationDoor;
  // Share the joints with the tapered top row of the curtain wall.
  function bank(a,b,count,kind){
    const w=front(a,b);
    const opening=kind==='open';
    if(kind==='closed')portal(w,count);
    else glassWall(w,materials,{sill:opening?3.58:sill,head,bays:count,rows:opening?6:8});
    for(let i=0;i<=count;i++){
      if(i===count&&b!==corner)continue;
      const d=a+(b-a)*i/count;
      frame.box(seal,3.026,3.146,head,11.32+canopyLift(glassLine,d),-d-.023,-d+.023);
    }
    return w;
  }
  bank(stairFace,start,2);
  const lintel=bank(start,doorEnd,2,'open');
  bank(doorEnd,23.65,11);
  bank(23.65,27.35,4,'closed');
  bank(27.35,corner,2);
  // A deep folded portal continues around the open leaves on the
  // registration side. Keep the full existing doorway between jambs.
  lintel.box(shade,-.16,lintel.length+.16,3.46,3.61,-.54,.22);
  lintel.box(metal,-.18,lintel.length+.18,3.56,3.65,.17,.25);
  for(const u of [-.16,lintel.length]){
    lintel.box(shade,u,u+.16,sill,3.46,-.54,.19);
    lintel.box(metal,u,u+.16,sill,3.52,.18,.24);
  }
  // The Public Works colonnade view puts the portal slightly to
  // the wall side of the two glass fins. Estimate the widths against
  // the existing return and keep the pitched spandrel above it.
  const end=local(passengerSlot.inner,corner,glassLine,corner);
  const width=end.length, a=width*.225,b=width*.72;
  const transom=sill+.27*(head-sill);
  end.panel(glass,0,width,transom,head);
  for(const [l,r] of [[0,a],[b,width]]){
    end.panel(glass,l,r,sill,transom);
    end.box(clamp,l,r,sill,sill+.14,-.08,.025);
    end.box(seal,l,r,sill+1.37,sill+1.406,-.022,.013);
  }
  for(const x of [0,width])end.box(seal,x-.023,x+.023,sill,head,-.09,.016);
  end.box(shade,0,width,head-.12,head+.015,-.16,.025);
  end.box(metal,0,width,head-.13,head-.095,-.17,.035);
  for(let i=0;i<6;i++){
    const y=transom+(head-transom)*i/6;
    end.box(seal,0,width,y-.018,y+.018,-.024,.013);
  }
  for(const x of [width*.29,width*.706]){
    end.box(seal,x-.026,x+.026,transom,head,-.09,.02);
    end.box(materials.edge,x+.016,x+.047,transom,head,-.074,.024);
    end.box(materials.blade,x-.032,x+.032,transom+.06,head,-.62,-.09);
    end.box(materials.edge,x-.04,x+.04,transom+.06,head,-.64,-.60);
    for(let i=1;i<6;i++){
      const y=transom+(head-transom)*i/6;
      end.box(metal,x-.072,x+.072,y-.066,y+.066,.024,.078);
    }
  }
  // Recess the closed leaves behind a folded header. Keep all the
  // depth on the hall side of the boundary at the covered walk.
  for(const l of [a,b-.115]){
    end.box(shade,l,l+.115,sill,transom,-.26,.032);
    end.box(metal,l,l+.036,sill,transom,-.07,.039);
  }
  end.box(shade,a-.05,b+.05,transom-.135,transom-.045,-.29,.036);
  end.box(metal,a-.06,b+.06,transom-.045,transom+.055,-.07,.04);
  const mid=(a+b)/2;
  for(const [l,r] of [[a+.115,mid],[mid,b-.115]]){
    end.panel(glass,l,r,sill+.21,transom-.135,-.205);
    end.box(clamp,l,r,sill,sill+.21,-.25,-.165);
  }
  end.box(seal,mid-.012,mid+.012,sill,transom-.135,-.22,-.19);
  frame.box(shade,glassLine,passengerSlot.inner,deck,sill,-29.26,-29.04);
  frame.box(metal,glassLine,passengerSlot.inner,sill-.045,sill,-29.28,-corner);
  frame.box(shade,glassLine-.06,glassLine+.09,deck,sill,-corner,-.25);
}

// Terminal coordinates, in metres. The Port lawn photo gives the two
// overhangs. The aerial fixes the long light and the start of the plant
// spine. The rise and depth of the folded edges are visual estimates.
const lightWell={left:14.06,right:19.09,front:-12,back:-37};
const spring=-canopyCrest;
// Shared limits for the roof mesh and its reflection in the plaza glass.
// Scale the Port lawn view against the 19.9 m hall glazing. The
// fascia spans about 23 m, with the deeper return on the quay side.
const hallLeft=18.27,hallRight=41.06,hallFront=3.02;
const hallSoffit=13.68, hallBack=133.2;
// The Port view shows the outer flange almost edge-on. Estimate the
// rise of the metal liner from the glass header to the recessed nose.
const linerRise=.15, hallFace=.44, beamDepth=.25, edgeInset=.22;
const hallPitch=linerRise/(hallFront-edgeInset-beamDepth+hallFace);
const hallSunSlope=.89;

// The Port's lawn photograph shows a blue-grey web set between silver
// flanges. Map it in bays along each edge so the lip shades the full run,
// including the sloping returns. Filter the seams at promenade distance.
function fasciaWeb(batch,solid){
  const width=256,height=64,pixels=new Uint8Array(width*height*4);
  for(let j=0;j<height;j++){
    const v=(j+.5)/height;
    const lip=1-.62*Math.exp((v-1)*5)-.28*Math.exp(-v*13);
    for(let i=0;i<width;i++){
      const joint=i===0 || i===width-1 ? .47 : i===1 ? 1.09 : 1;
      const value=Math.round(186*lip*joint);
      pixels.set([value,value,value,255],4*(j*width+i));
    }
  }
  const map=new THREE.DataTexture(pixels,width,height);
  map.wrapS=THREE.RepeatWrapping;
  map.colorSpace=THREE.SRGBColorSpace;
  map.generateMipmaps=true;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.magFilter=THREE.LinearFilter;
  map.anisotropy=4;
  map.needsUpdate=true;
  const web=solid('#b6c6ce',.45);
  web.map=web.emissiveMap=map;
  web.emissive.set('#465561');
  batch.surfaceUVs??=new Map();
  batch.surfaceUVs.set(web,[]);
  return web;
}

function roofEdge(batch,frame,bounds,{metal,dark,trim,membrane,web},west=false){
  const [a,b,back,front,y,rise]=bounds;
  const point=(x,z,h)=>frame.point(x,y+rise*(x-a)/(b-a)+h+(west?canopyLift(x,-z):0),z);
  // One section around the exposed perimeter. Stop the inner fold at
  // the light well so neither its coping nor its deck runs through glass.
  // The passenger-drive view shows a broad pale face over a dark
  // undercut. Fold the upper weathering back to the membrane, following
  // both changes of pitch and mitring into the plaza return.
  const section=west ? [
    [0,.17],[-.16,.17,dark],[-.16,.035,metal],[-.10,0,trim],[-.055,0,trim],
    [-.055,.13,dark],[.045,.13,dark],[.085,.048,metal],[.415,.048,trim],
    [.435,.13,metal],[.49,.13,dark],[.49,0,metal],[.57,0,trim],
    [.57,.23,metal],[.24,.26,metal],
  ] : [
    // The ship view shows a pale two-stage nose with a recessed
    // blue-grey web. Return the lower flange under the hall lining.
    [0,.17],[-.16,.17,dark],[-.16,.045,metal],[-.095,0,trim],[-.045,0,trim],
    [-.045,.185,dark],[.02,.185,dark],[.06,.105,metal],[.38,.105,web],
    [.41,.18,metal],[.46,.18,dark],[.46,0,metal],[.55,0,trim],
    [.55,.26,metal],[.24,.26,metal],
  ];
  const spine=serviceFace;
  const profiles=section.map(([h,inset])=>{
    const l=a+inset,r=b-inset,f=front-inset,k=back+inset;
    if(west)return [point(spine,k,h),point(l,k,h),point(l,-passengerSlot.end,h),point(l,spring,h),point(l,-.23,h),
      point(l,f,h),point(r,f,h),point(r,lightWell.front+inset,h),point(lightWell.left,lightWell.front+inset,h)];
    return [point(r,k,h),point(l,k,h),point(l,f,h),point(r,f,h),point(r,k,h)];
  });
  for(let j=1;j<section.length;j++){
    const prev=profiles[j-1],curr=profiles[j];
    // Keep the bay phase continuous through the change of pitch on
    // the west drive. The transverse edges have full panels at both ends.
    let u=0;
    for(let i=1;i<curr.length;i++){
      if(section[j][2]===web){
        const [x,,z]=curr[i-1], [nextX,,nextZ]=curr[i];
        const run=Math.hypot(nextX-x,nextZ-z);
        const end=u+(west && i>=2 && i<=5 ? run/3 : Math.max(1,Math.round(run/2.9)));
        batch.surfaceUVs.get(web).push(u,0,end,0,end,1,u,0,end,1,u,1);
        u=west && i>=2 && i<5 ? end : 0;
      }
      batch.quad(section[j][2],prev[i-1],prev[i],curr[i],curr[i-1]);
    }
  }
  function skin(mat,[h,inset]){
    const l=a+inset,r=b-inset;
    function faceStrip(x0,x1,z0,z1){
      const face=[point(x0,z0,h),point(x1,z0,h),point(x1,z1,h),point(x0,z1,h)];
      batch.quad(mat,...(h===0?face:face.reverse()));
    }
    if(!west){
      if(h===0)return faceStrip(l,r,back+inset,front-inset);
      // The long roof is uninterrupted in the aerial. Estimate a
      // shallow crown, with narrow drainage runs inside both copings.
      // Hip both ends back to the existing folded perimeter height.
      const mid=(l+r)/2,near=front-inset,far=back+inset;
      const profile=[[l,0],[l+.33,-.035],[l+.64,-.035],[mid,.196],
        [r-.64,-.035],[r-.33,-.035],[r,0]];
      const row=(z,t)=>profile.map(([x,lift])=>point(x,z,h+lift*t));
      let prev=row(near,0);
      for(const next of [row(near-6,1),row(far+6,1),row(far,0)]){
        for(let i=1;i<next.length;i++)batch.quad(mat,prev[i-1],prev[i],next[i],next[i-1]);
        prev=next;
      }
      return;
    }
    const strip=(x0,x1,z0,z1)=>canopyPanels(x0,x1,-z1,-z0,
      (a,b,near,far)=>faceStrip(a,b,-far,-near));
    const {outer,inner,start,end}=passengerSlot;
    strip(l,spine,back+inset,-end);
    strip(l,outer,-end,-start);
    strip(inner,spine,-end,-start);
    strip(l,spine,-start,lightWell.back);
    strip(l,lightWell.left,lightWell.back,spring);
    strip(l,lightWell.left,spring,lightWell.front);
    strip(l,lightWell.left,lightWell.front,front-inset);
    strip(lightWell.left,r,lightWell.front+inset,front-inset);
  }
  skin(dark,section[0]);
  skin(membrane,section.at(-1));
}

// The long blue strip sits between the rising registration roof and
// the higher hall. Pitch the glazing back to the low sheet, landing the
// ends on the recessed link and the first raised equipment enclosure.
function rooflight(batch,frame,plaza,solid,{metal,trim,shade}){
  const {left,right,front,back}=lightWell;
  const glass=plaza.apply(solid('#497d85',.23),{strength:.49,blur:.32});
  const sill=x=>12.66+.085*(x-left);
  const p=(x,z,h=0)=>frame.point(x,sill(x)+h,z);
  const foot=(x,z)=>frame.point(x,11.89,z);
  for(const z of [back,front])
    batch.quad(shade,foot(left,z),foot(right,z),p(right,z),p(left,z));
  for(const x of [left,right]){
    batch.quad(shade,foot(x,back),foot(x,front),p(x,front),p(x,back));
    frame.box(trim,x-.07,x+.07,sill(x)-.11,sill(x)+.07,back,front);
  }
  const strip=(material,z0,z1,h)=>batch.quad(material,
    p(left,z1,h),p(right,z1,h),p(right,z0,h),p(left,z0,h));
  strip(glass,back,front,0);
  for(let i=0;i<=12;i++){
    const z=back+.06+(front-back-.12)*i/12;
    strip(i===0||i===12?trim:metal,z-.055,z+.055,.04);
    for(const edge of [z-.055,z+.055])
      batch.quad(shade,p(left,edge),p(right,edge),p(right,edge,.04),p(left,edge,.04));
  }
}

// SF Public Works' plaza and dusk views show a double door and four
// narrower leaves with sidelights. The second line of frames, about 3 m
// behind the outer glass, is scenery. Only registration is enterable.
// Use the same jambs for the daylight, threshold and return geometry.
const portal={start:24.03,middle:29.55,end:35.07,head:4.78,transom:3.82};

// Retain the plaza sun mask. The sheltered paving also loses diffuse
// skylight towards the back of the recess and at the two folded jambs.
function shelterPaving(pavement,frame){
  const apply=pavement.onBeforeCompile,key=pavement.customProgramCacheKey();
  pavement.customProgramCacheKey=()=>key+'/terminal-recess';
  pavement.onBeforeCompile=(shader,renderer)=>{
    apply.call(pavement,shader,renderer);
    shader.uniforms.entryAxis={value:new THREE.Vector4(...frame.origin,frame.tx,frame.tz)};
    shader.vertexShader='uniform vec4 entryAxis; varying vec2 entryXZ;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`#include <begin_vertex>
        vec2 delta=position.xz-entryAxis.xy;
        entryXZ=vec2(dot(delta,entryAxis.zw),dot(delta,vec2(entryAxis.w,-entryAxis.z)));`);
    shader.fragmentShader='varying vec2 entryXZ;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        float x=entryXZ.x, d=entryXZ.y;
        float side=min(x-19.03,39.1-x);
        float cover=smoothstep(-.52,.64,side)*smoothstep(${hallFace}-.65,3.42,d);
        float opening=smoothstep(-.18,.18,min(x-${portal.start},${portal.end}-x));
        float wallDist=max(0.,3.40-d);
        float base=exp(-wallDist*4.4)*(1.-opening*.59)*smoothstep(17.6,17.9,x)
                  *(1.-smoothstep(39.,39.25,x));
        float fade=1.-smoothstep(3.42,3.55,d);
        outgoingLight*=mix(vec3(1.),vec3(.42,.52,.64),cover*fade)*(1.-.6*base*fade);
        #include <opaque_fragment>`);
  };
}

function plazaDoors(frame, deck, finishes) {
  const {sidingMetal,shade,dark,metal,doorGlass,clamp,ceiling,seal} = finishes;
  // The pair of openings spans just over half the upper glass in
  // the Port photograph. Deep folded jambs return to the closed leaves.
  const {start,middle,end,head,transom}=portal;
  const wall=sidingMetal.clone();
  wall.color.set('#c3cfd7');
  // Reflected sky is cut off by the recess. Retain the reflected
  // plaza in the lower panes while letting the inner bank show through.
  const reflectDoor=doorGlass.onBeforeCompile;
  doorGlass.customProgramCacheKey=()=>'pier27-entrance-glazing';
  doorGlass.onBeforeCompile=shader=>{
    reflectDoor(shader);
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float hood=smoothstep(2.65,4.50,vRoomWorld.y);
      float pavement=1.-smoothstep(-.17,.11,eyeRay.y);
      outgoingLight*=mix(vec3(.72,.92,1.02),vec3(.21,.33,.42),hood);
      outgoingLight+=vec3(.035,.056,.072)*pavement;
      diffuseColor.a=mix(.46,.81,hood)+.09*grazing;
      #include <opaque_fragment>`);
  };
  const jamb=metal.clone();
  jamb.color.set('#829397');
  jamb.emissive.set('#253339');
  // The covered right bank has substantially wider silver rails. Keep
  // the two sidelights beside the left pair open to the inner glazing.
  const steel=metal.clone();
  steel.color.set('#637478');
  steel.emissive.set('#222b32');
  // The gate is well outside the dynamic shadow camera. Shade the siding
  // beneath the projecting hall, retaining the ribbed metal finish.
  wall.onBeforeCompile=shader=>{
    shader.uniforms.doorAxis={value:new THREE.Vector4(...frame.origin,frame.tx,frame.tz)};
    shader.vertexShader='uniform vec4 doorAxis; varying vec2 apronPoint;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`#include <begin_vertex>
        apronPoint=vec2(dot(position.xz-doorAxis.xy,doorAxis.zw),position.y);`);
    shader.fragmentShader='varying vec2 apronPoint;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        float spill=1.-smoothstep(1.6,5.3,apronPoint.y);
        float sun=smoothstep(38.9,39.18,apronPoint.x+.68*(5.82-apronPoint.y));
        vec3 indirect=mix(vec3(.09,.13,.19),vec3(.52,.57,.63),spill);
        float dist=max(0.,max(${start}-apronPoint.x,apronPoint.x-${end}));
        float reveal=length(vec2(dist,max(0.,apronPoint.y-${head})));
        float joint=abs(fract((apronPoint.y-1.33)/.92+.5)-.5);
        indirect*=(1.-.45*exp(-reveal*3.5))*(1.-.25*exp(-joint*25.));
        outgoingLight*=mix(indirect,vec3(1.23,1.21,1.18),sun)
                      *mix(.66,1.,smoothstep(1.06,1.37,apronPoint.y));
        #include <opaque_fragment>
      `);
  };
  frame.box(wall,17.6,start,deck,head,-4.4,-3.4);
  frame.box(wall,end,38.78,deck,head,-4.4,-3.4);
  frame.box(wall,17.6,38.78,head,5.82,-4.4,-3.4);
  for(const y of [1.33,2.25,3.17,4.09,5.01]){
    const spans=y<head?[[17.6,start],[end,39]]:[[17.6,39]];
    for(const [a,b] of spans){
      frame.box(shade,a,b,y-.025,y,-3.405,-3.38);
      frame.box(clamp,a,b,y,y+.044,-3.405,-3.365);
    }
  }
  // The fluted courses continue to a folded corner. Keep the vertical
  // seams recessed in shade, with a deep reveal framing the entry.
  for(const x of [19.2,21.6,middle,36.81,38.18])
    frame.panel(shade,x-.016,x+.016,x===middle?head:deck,5.82,-3.355);
  frame.box(metal,38.78,39.02,deck,5.82,-3.63,-3.36);
  // Fold the head back into the recessed transom. The returns get
  // narrower towards the inner doors, below a continuous shade pocket.
  const hood=[[.25,3.39],[.19,3.19],[.06,3.19],[0,3.25],[-.10,4.39]];
  const faces=[metal,jamb,shade,dark];
  const at=(x,[h,d])=>frame.point(x,head+h,-d);
  for(let i=0;i<faces.length;i++){
    const a=hood[i],b=hood[i+1];
    frame.batch.quad(faces[i],at(start-.17,a),at(end+.17,a),at(end+.17,b),at(start-.17,b));
  }
  for(const x of [start-.17,end+.17]){
    for(let i=1;i<hood.length-1;i++)frame.batch.triangle(shade,at(x,hood[0]),at(x,hood[i]),at(x,hood[i+1]));
  }
  for(const x of [start,end]){
    const side=x===start?1:-1;
    const reveal=[[x-side*.13,3.397],[x-side*.08,3.31],[x+.06*side,3.31],
      [x+.18*side,4.21],[x+.18*side,4.43]];
    for(let i=0;i<reveal.length-1;i++){
      const [a,d]=reveal[i],[b,e]=reveal[i+1];
      frame.batch.quad([shade,jamb,steel,dark][i],frame.point(a,deck,-d),frame.point(b,deck,-e),
        frame.point(b,head,-e),frame.point(a,head,-d));
    }
  }
  // Set the threshold inside the old opening. The plaza stops at 3.34 m.
  frame.box(shade,17.62,39.06,deck-.17,deck-.003,-3.48,-3.28);
  frame.box(steel,start,end,deck-.02,deck+.012,-4.46,-3.35);
  frame.box(dark,start,end,deck+.012,deck+.025,-4.34,-3.53);
  frame.box(ceiling,start,end,head-.075,head,-9.12,-4.39);
  frame.box(shade,start,end,deck,deck+.048,-9.12,-4.36);
  for(const x of [start,end])frame.box(dark,x-.085,x+.085,deck,head,-9.12,-4.4);
  // The Public Works plaza photograph shows transmitted light
  // through the inner bank of doors. Recess the backing behind the
  // frames, with a shaded floor and a band of daylight at eye level.
  const daylight=new THREE.MeshBasicMaterial({color:'#7d9faa'});
  frame.box(dark,start,end,deck,head,-9.12,-9.08);
  // Only the two sidelights admit the distant strip of bay light.
  for(const x of [start+.16,middle-1.46]){
    frame.panel(daylight,x,x+1.26,deck+.64,head-.24,-9.04);
    frame.box(shade,x+.58,x+.66,deck+.64,head-.24,-9.06,-8.97);
    frame.box(dark,x,x+1.26,transom-.11,transom,-9.07,-8.91);
  }
  frame.box(shade,middle-.12,middle+.12,deck+.012,head,-4.48,-3.48);
  frame.box(steel,middle-.098,middle+.098,deck+.012,head,-3.48,-3.42);
  for(const [a,b,count,width] of [[start,middle-.12,2,1.29],[middle+.12,end,4,1.23]]){
    const left=(a+b-count*width)/2, right=b-(left-a);
    const wide=count===4,rail=wide ? .12 : .084;
    const finish=wide?jamb:steel;
    frame.panel(doorGlass,a,b,deck+.05,head-.075,-4.4);
    // Pair the transom divisions with the leaves. Each bank returns
    // to an inner frame, including the outside edges of the sidelights.
    frame.box(seal,a,b,head-.17,head-.075,-4.48,-4.32);
    frame.box(shade,a,b,deck+.04,deck+.12,-4.46,-4.3);
    for(const x of [a+.06,b-.06])frame.box(steel,x-.06,x+.06,deck,head,-7.35,-7.20);
    frame.box(shade,a,b,transom,head-.075,-7.35,-7.21);
    frame.box(finish,a,b,transom-.11,transom,-4.47,-4.24);
    for(const x of [a+.075,b-.075])frame.box(shade,x-.04,x+.04,deck,head,-4.44,-4.33);
    for(const x of [left,right])frame.box(steel,x-.045,x+.045,deck,head,-4.46,-4.28);
    // Recess the inner bank on the same axes as the outer doors.
    // Its frame shows through the glass at an angle from the garden.
    frame.box(clamp,right-.052,right+.052,deck,transom,-7.33,-7.21);
    for(let i=0;i<count;i++){
      const x=left+i*width;
      frame.box(clamp,x-.052,x+.052,deck,transom,-7.33,-7.21);
      frame.box(finish,x,x+width,deck+.05,deck+.25,-4.44,-4.26);
      frame.box(finish,x,x+width,transom-.23,transom-.11,-4.44,-4.26);
      for(const u of [x,x+width-rail])
        frame.box(finish,u,u+rail,deck+.25,transom-.23,-4.44,-4.26);
      const pull=i%2===0?x+width-rail-.04:x+rail+.04;
      frame.box(clamp,pull-.022,pull+.022,deck+.73,deck+1.52,-4.42,-4.18);
      if(i>0 && i%2===0)frame.box(steel,x-.04,x+.04,transom,head-.17,-4.43,-4.29);
    }
    for(const y of [deck+.16,transom-.16])
      frame.box(clamp,a,b,y,y+.09,-7.32,-7.19);
    frame.box(metal,a+.67,b-.67,head-.116,head-.07,-6.13,-5.91);
  }
}

// Closed plaza doors below the first transom at the stair, separate
// from the open registration doors around the corner on the west arcade.
function stairFront(local,deck,m,metal,shade){
  const w=local(glassLine,stairFace,15,stairFace);
  const bay=stairBay, sill=deck+.05, top=11.96, head=3.94;
  const left=bay,right=3*bay;
  glassWall(w,m,{sill:head,head:top,bays:8,rows:5});
  // Cut the opening out of the curtain wall. The outer frame projects
  // over the landing, the two leaves sit back on the glass line.
  for(const [a,b] of [[0,left],[right,w.length]]){
    w.panel(m.glass,a,b,sill,head);
    w.box(shade,a,b,deck-.01,sill+.08,-.09,.045);
    w.box(m.seal,a,b,head-.046,head,-.115,.023);
  }
  for(let i=0;i<=8;i++){
    const x=i*bay;
    if(i!==2)w.box(m.seal,x-.03,x+.03,sill,head,-.115,.023);
  }
  w.box(shade,left-.14,right+.14,head-.15,head+.1,-.1,.24);
  w.box(metal,left-.155,right+.155,head-.08,head+.11,.22,.27);
  for(const jamb of [left,right]){
    w.box(shade,jamb-.085,jamb+.085,sill,head-.15,-.10,.19);
    w.box(metal,jamb-.085,jamb+.085,sill,head-.15,.19,.235);
  }
  for(let i=1;i<=2;i++){
    const x=bay*i;
    w.panel(m.glass,x,x+bay,sill+.17,head-.15);
    for(const u of [x,x+bay-.046])w.box(metal,u,u+.046,sill,head-.15,-.055,.034);
    w.box(metal,x,x+bay,sill,sill+.17,-.065,.043);
    w.box(metal,x+.046,x+bay-.046,sill+1,sill+1.052,-.09,.068);
  }
}

// Carry the 45 mm arcade curb down to the plaza across the full
// entrance. Share the flare triangles with the ground sampler. The
// taper and joint positions are estimated from the lawn photograph.
function stairLanding(ground,frame,deck,concrete){
  const edge=flowerBed.minX, toe=flowerBed.near;
  const at=(x,d,h)=>frame.point(x,deck+h,-d);
  const grade=d=>.003+.047*(d-toe)/(stairFace-toe);
  const corner=at(glassLine,-1.4,.045);
  const join=at(edge,-1.4,grade(-1.4));
  ground.quad(concrete,at(-.82,toe,.003),at(glassLine,toe,.003),corner,at(-.82,-1.4,.045));
  ground.quad(concrete,at(glassLine,toe,.003),at(edge,toe,.003),join,corner);
  ground.quad(concrete,corner,join,at(edge,stairFace,.05),at(glassLine,stairFace,.05));
  // Close the curb ends without registering their vertical faces as floors.
  ground.batch.quad(concrete,at(-.82,toe,.003),at(-.82,-1.4,.045),
    at(-.82,-1.4,-.008),at(-.82,toe,-.008));
  ground.batch.quad(concrete,at(edge,toe,.003),at(edge,stairFace,.05),
    at(edge,stairFace,0),at(edge,toe,0));
}

function flaxBed(batch,frame,solid,deck){
  const {minX,maxX,near,far}=flowerBed;
  frame.box(solid('#5f6060'),minX,maxX,deck,deck+.16,-far,-near);
  const tones=['#513e30','#6c542e','#866b34','#49362b','#96814a'].map(c=>solid(c));
  let seed=27123;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  // Folded flax leaves rise in fans and curl forward over the lip.
  for(let i=0;i<27;i++){
    const x=minX+.44+(maxX-minX-.88)*i/26,d=1.04+.77*rand(),h=1.38+1.07*rand(),axis=rand()*Math.PI;
    for(let j=0;j<20;j++){
      const a=axis+(j%2)*Math.PI+(rand()-.5)*1.35,c=Math.cos(a),s=Math.sin(a);
      const reach=.24+rand()*.69,height=h*(.48+.62*rand()),w=.050+.068*rand(),tint=tones[Math.floor(rand()*tones.length)];
      function leaf(t,k){
        const r=reach*t*t,width=Math.sin(Math.PI*t)*w;
        return frame.point(x+r*c+width*k*s,deck+.16+height*(1.94*t-1.27*t*t)+(k===0?width*.55:0),d+r*s-width*k*c);
      }
      for(let n=0;n<4;n++){
        const a=n/4,b=(n+1)/4;
        batch.quad(tint,leaf(a,-1),leaf(a,0),leaf(b,0),leaf(b,-1));
        batch.quad(tint,leaf(a,0),leaf(a,1),leaf(b,1),leaf(b,0));
      }
    }
  }
}

export function buildCruiseTerminal(batch,ground,wall,parent,solid,concrete,deck,instanceFixture,banner,apronAsphalt,pavement){
  const edge=(a,b)=>wall(xy(a),xy(b));
  const local=(x,d,u,v)=>edge(site(x,d),site(u,v));
  const frame=local(0,0,1,0);
  shelterPaving(pavement,frame);
  const metal=solid('#a6b1b3'),shade=solid('#4b595c'),dark=solid('#262f31'),seal=solid('#202a2a'),clamp=solid('#899694');
  const plaza=new RoomReflectionProbe(new URL('./textures/pier-27-plaza-probe.webp',import.meta.url).href,{
    origin:xy([-1014,73.5]),axis:[1,0],min:[-170,deck,-160],max:[170,50,160],capture:[0,7.1,0],
  });
  const glazing=plaza.apply(new THREE.MeshStandardMaterial({color:'#184553',roughness:.21,transparent:true,
    opacity:.67,side:THREE.DoubleSide,depthWrite:false}),{strength:.56,blur:.52,normalWeight:.19,backOpacity:.27});
  glazing.forceSinglePass=true;
  shadeCurtainWall(glazing,frame);
  const sideGlazing=plaza.apply(new THREE.MeshStandardMaterial({color:'#487573',roughness:.23,
    transparent:true,opacity:.38,depthWrite:false,side:THREE.DoubleSide}),{strength:.51,blur:.32,normalWeight:.028,backOpacity:.45});
  sideGlazing.forceSinglePass=true;
  shadeQuay(sideGlazing,frame,hallRight);
  // Backlit quay panes beyond the hall are much brighter than the
  // plaza face, especially between the fins seen from the lawn.
  sideGlazing.emissive.set('#81c3c6');
  const materials={glass:glazing,seal,clamp};
  const trim=solid('#d7dfdf',.38);
  // In the Public Works dusk view the upper hall is glazed down to
  // the folded sill. Keep the lower transom aligned with the quay.
  const upperHall={sill:6.43,head:13.85,rows:3,baseLight:1.82};
  const fascia=solid('#899ba2',.44);
  const inside=solid('#182622'),ceiling=solid('#2f3a3b');
  const doorGlass=plaza.apply(new THREE.MeshStandardMaterial({color:'#172936',roughness:.22,
    transparent:true,opacity:.56,depthWrite:false,side:THREE.DoubleSide}),
    {strength:.44,blur:.36,normalWeight:.22});
  doorGlass.forceSinglePass=true;
  // Keep the dark interior floor within the occupied hall. The quay
  // and the open service court sit at the lower apron elevation.
  batch.floor(inside,[[3.05,.25],[15,.25],[15,3.4],[38.5,3.4],[38.5,70.5],[6.9,70.5],
    [6.9,29.26],[3.05,29.26]].map(([x,d])=>xy(site(x,d))),deck+.023);

  const joint=solid('#586575');
  for(let d=1.4;d<westDepth;d+=2.68)frame.box(joint,-.80,glassLine,deck+.045,deck+.047,-d-.011,-d+.011);
  // The western arcade opens onto the paved passenger drop-off. The
  // nearest drive aisle and its turn follow OSM ways 562991038/562991041.
  const forecourt=[[-1034.69,71.92],[-1120.62,152.23],site(-19.40,117.58),site(-19.40,39),
    site(-2.15,39),site(-2.15,25.82),site(-12,25.82),site(-12,-6.2),[-1037.34,64]];
  // Continue the same paver grid across the triangular gap between
  // the lawn and garden pours. Keep the underlay below both edges.
  ground.floor(pavement,forecourt.map(xy),deck-.008);
  // Fine horizontal aluminum ribs shrink to a single brushed surface
  // in the lawn view. A mipmapped tile avoids shimmer and extra fins.
  const ribPixels=new Uint8Array(4*64);
  for(let i=0;i<64;i++){
    const wave=Math.cos(i*Math.PI/32),value=Math.round(221+19*wave-8*Math.sin(i*Math.PI/16));
    ribPixels.set([value,value,value,255],i*4);
  }
  const ribs=new THREE.DataTexture(ribPixels,1,64);ribs.colorSpace=THREE.SRGBColorSpace;
  ribs.wrapS=ribs.wrapT=THREE.RepeatWrapping;ribs.repeat.set(1,13.4);
  ribs.generateMipmaps=true;ribs.minFilter=THREE.LinearMipmapLinearFilter;ribs.magFilter=THREE.LinearFilter;ribs.needsUpdate=true;
  const sidingMetal=solid('#c3cdd0',.48);sidingMetal.map=ribs;sidingMetal.userData.wallTiling=true;
  const membrane=solid('#a9b4af',.9);
  const map=new THREE.TextureLoader().load(new URL('./textures/observatory-roof-membrane.webp',import.meta.url).href);
  map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.repeat.setScalar(.14);
  map.rotation=-Math.atan2(frame.tz,frame.tx);
  map.anisotropy=4;
  membrane.map=map;
  membrane.userData.groundTiling=true;
  // Keep all three rows of lights on the same datum as the plaza
  // return. The enclosed hall has a second, shaded layer behind the glass.
  const quayWindows=(w,recessed=false)=>glassWall(w,{...materials,glass:sideGlazing},recessed
    ? {sill:upperHall.sill+upperHall.baseLight,head:upperHall.head,rows:2,pitch:1.71}
    : {...upperHall,pitch:1.71});
  const eaves=buildTerminalQuay(batch,frame,local,solid,{metal,shade,dark,trim,sidingMetal,plaza,concrete,membrane},quayWindows);
  const driveSurface=pickupAsphalt(apronAsphalt,frame);
  const {tactile,slabs,lining}=buildPassengerWalk(ground,frame,local,(x,d)=>xy(site(x,d)),parent,solid,plaza,deck,westDepth,
    {asphalt:driveSurface,parking:apronAsphalt,pavement},arcade.map(xy));
  const registrationGlass=plaza.apply(new THREE.MeshStandardMaterial({color:'#235754',roughness:.19,
    transparent:true,opacity:.51,side:THREE.DoubleSide,depthWrite:false}),
    {strength:.68,blur:.25,normalWeight:.35,backOpacity:.36});
  registrationGlass.forceSinglePass=true;
  shadeCurtainWall(registrationGlass,frame);
  const westMaterials={...materials,glass:registrationGlass,blade:solid('#407569'),edge:solid('#a9c5b9')};
  registrationCorner(local,frame,deck,westMaterials,metal,shade);
  buildParkingWalk(batch,ground,frame,local,(x,d)=>xy(site(x,d)),solid,apronAsphalt,tactile,driveSurface);
  buildWaitingCourt(batch,ground,frame,local,(x,d)=>xy(site(x,d)),solid,parent,instanceFixture,banner,deck,tactile,slabs.map);
  stairFront(local,deck,westMaterials,metal,shade);
  stairLanding(ground,frame,deck,slabs);
  frame.box(concrete,glassLine,15,deck-.14,deck,-.25,0);
  buildRegistration(batch,ground,frame,(x,d)=>xy(site(x,d)),solid,deck,sidingMetal,passengerSlot.inner,
    pitchedCanopy(frame),canopyPanels);
  // In the Public Works fence view the lower eave stops just beyond
  // the stair glass. Its short return overlaps the hall in oblique views.
  // Keep the high roof proud of the glass but expose the link in between.
  const roofStep=15.62;
  // The link sits back between the two curtain walls, behind the low screen.
  // The west roof shades the recessed metal link above the screen.
  const link=sidingMetal.clone();
  link.color.set('#bfced0');
  // The recessed siding catches a wedge of sky between the two caps
  // in the Port photo. Fit the diagonal in the terminal's local frame.
  link.onBeforeCompile=shader=>{
    shader.uniforms.linkFrame={value:new THREE.Vector4(...frame.origin,frame.tx,frame.tz)};
    shader.vertexShader='uniform vec4 linkFrame; varying vec2 linkPoint;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`
        #include <begin_vertex>
        linkPoint=vec2(dot(position.xz-linkFrame.xy,linkFrame.zw)-15.04,position.y);
      `);
    shader.fragmentShader='varying vec2 linkPoint;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        float wedge=smoothstep(10.52,10.72,linkPoint.y+linkPoint.x*.94);
        float lip=1.-smoothstep(11.91,12.53,linkPoint.y);
        outgoingLight*=mix(vec3(.11,.16,.22),vec3(.81,.87,.93),wedge)*(.36+.64*lip);
        #include <opaque_fragment>
      `);
  };
  // The hall roof is the darker of the two broad planes in the aerial.
  const hallSkin=membrane.clone();
  hallSkin.color.set('#929f9c');
  // Long, low-contrast membrane runs on the broad hall in the
  // aerial. Estimate twelve widths between the folded edges. Filter
  // the laps in screen space so the far end stays quiet in motion.
  const hallDeck=hallSkin.clone();
  hallDeck.onBeforeCompile=shader=>{
    shader.uniforms.deckFrame={value:new THREE.Vector4(...frame.origin,frame.tx,frame.tz)};
    shader.uniforms.deckRect={value:new THREE.Vector4(hallLeft+.26,-hallFront+.26,hallRight-.26,hallBack-.26)};
    shader.vertexShader='uniform vec4 deckFrame; varying vec2 deckPoint;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`
        #include <begin_vertex>
        vec2 delta=position.xz-deckFrame.xy;
        deckPoint=vec2(dot(delta,deckFrame.zw),dot(delta,vec2(deckFrame.w,-deckFrame.z)));
      `);
    shader.fragmentShader='uniform vec4 deckRect; varying vec2 deckPoint;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        vec2 along=deckPoint-deckRect.xy;
        vec2 rim=min(along,deckRect.zw-deckPoint);
        float course=12.*along.x/(deckRect.z-deckRect.x);
        float aa=max(.002,fwidth(course));
        float lap=abs(fract(course+.5)-.5);
        float shade=1.-.45*exp(-max(0.,min(rim.x,rim.y))*2.4);
        float pan=1.-smoothstep(.14,.20+fwidth(rim.x),abs(rim.x-.485));
        shade*=1.-.29*pan*smoothstep(0.,6.,rim.y);
        float roll=.045*sin(floor(course)*4.7);
        float join=(1.-smoothstep(.0,.012+aa,lap))*.23*.012/(.012+aa);
        outgoingLight*=shade*(1.+(roll-join)*(1.-smoothstep(.15,.65,aa)));
        #include <opaque_fragment>
      `);
  };
  // The fluted link rises from the stair roof to the high hall.
  // Rise and overlap estimated from the Port and Public Works lawn views.
  const linkHead=12.57,highHead=13.69;
  frame.box(link,15.04,19.10,5.82,linkHead,-3.5,-2.92);
  frame.box(sidingMetal,15.04,17.67,deck,5.82,-3.49,-1.53);
  for(let y=5.8;y<linkHead;y+=.84)frame.panel(clamp,15.04,19.08,y,y+.028,-2.91);
  frame.box(shade,14.98,15.08,deck,linkHead,-2.94,-.22);
  const lowEnd=roofStep-.20;
  // Tuck the back edge into the rooflight end plate.
  const rear=lightWell.front-.015;
  const wedge=(x,y,z)=>frame.point(x,y,z);
  // Inclined metal roof between the two independent eaves. Return the
  // exposed face of the folded head down onto the siding over the plaza.
  for(const z of [-2.92,rear]){
    batch.triangle(link,wedge(lowEnd,linkHead,z),wedge(19.1,linkHead,z),wedge(19.1,highHead,z));
  }
  const rake=(z,lift)=>[wedge(lowEnd,linkHead+lift,z),wedge(19.1,highHead+lift,z)];
  const fold=(mat,a,b)=>{
    const [p,q]=a,[s,t]=b;
    batch.quad(mat,p,q,t,s);
  };
  fold(hallSkin,rake(rear,.07),rake(-2.77,.07));
  fold(trim,rake(-2.77,.07),rake(-2.77,-.08));
  fold(shade,rake(-2.77,-.08),rake(-2.94,-.08));
  fold(metal,rake(rear,0),rake(rear,.07));
  // Close the two ends up to the underside of the adjacent roofs.
  for(const [x,y] of [[lowEnd,linkHead],[19.1,highHead]]){
    batch.quad(shade,wedge(x,y,rear),wedge(x,y,-2.77),
      wedge(x,y+.07,-2.77),wedge(x,y+.07,rear));
  }
  frame.box(dark,15.05,lowEnd,12.34,linkHead,-2.96,-2.78);
  frame.box(shade,lightWell.left,19.10,11.68,12.14,rear,-3.5);
  frame.box(shade,19.10,19.27,11.95,14.08,-70.5,-11.98);
  frame.box(dark,19.22,19.37,12.08,13.97,rear,-3.39);
  glassWall(local(19.1,-rear,19.1,3.4),{...materials,glass:sideGlazing},
    {sill:12.08,head:13.86,pitch:1.42,rows:1});
  frame.box(metal,15.02,19.18,6.16,6.34,-2.94,-2.68);
  frame.box(shade,15.02,19.17,5.94,6.16,-2.94,-2.73);
  frame.box(shade,15.05,17.67,deck-.14,deck-.004,-1.59,-1.47);
  // The hall stands almost flush with the stair glazing in the lawn
  // view. Estimate a 2.96 m cantilever over the recessed entry. Use the
  // same plane for the folded sill, glass returns, ceiling and eaves.
  const faceD=hallFace;
  const eastFront=local(19.1,faceD,39,faceD),eastSide=local(39,faceD,39,21.5);
  // The Public Works oblique view shows the depth of the glass fins
  // behind the joints. Run the fins down to the floor and align
  // every fourth blade with a structural bay.
  const hallBays=16, bayWidth=eastFront.length/hallBays;
  glassWall(eastFront,materials,{...upperHall,bays:hallBays});
  const sideBays=12;
  glassWall(eastSide,{...materials,glass:sideGlazing},{...upperHall,pitch:eastSide.length/sideBays});
  const fin=solid('#20363e'),bayLight=solid('#92aeb7');
  bayLight.emissive.set('#88afbc');
  // Leave the thin laminated fins translucent between the deep
  // structural webs. The exposed edges pick up the brighter quay.
  const blade=new THREE.MeshStandardMaterial({color:'#498786',roughness:.26,
    transparent:true,opacity:.32,depthWrite:false,side:THREE.DoubleSide});
  blade.forceSinglePass=true;
  for(let i=1;i<hallBays;i++){
    const u=i*bayWidth,main=i%4===0,depth=main ? .85 : .48;
    if(main)eastFront.box(fin,u-.045,u+.045,upperHall.sill,13.53,-depth,-.09);
    else local(19.1+u,faceD+.1,19.1+u,faceD+depth).panel(blade,0,depth-.1,6.68,13.53);
    eastFront.box(main ? clamp : bayLight,u-.024,u+.024,6.68,13.53,-depth-.04,-depth);
  }
  // Floor edge behind the glass, with a recessed shoe for the blades.
  eastFront.box(fin,0,eastFront.length,6.44,6.65,-1.14,-.10);
  eastFront.box(metal,0,eastFront.length,6.65,6.69,-1.14,-.10);
  // Fold the landing edge around the corner, leaving the lights above
  // it open. Deep structural blades stand behind every third glazing fin.
  eastSide.box(shade,0,eastSide.length,6.28,6.43,-.92,.09);
  eastSide.box(metal,0,eastSide.length,6.32,6.4,.09,.17);
  for(let i=1;i<sideBays;i++){
    const d=i*eastSide.length/sideBays;
    const depth=i%3===0?1.12:.52,width=i%3===0?.085:.033;
    eastSide.box(fin,d-width,d+width,6.44,13.73,-depth,-.09);
    eastSide.box(bayLight,d-width,d+width,6.44,13.73,-depth-.045,-depth);
  }
  glassWall(local(19.1,3.4,19.1,faceD),materials,{...upperHall,pitch:1.42});
  // The raised hall cantilevers over the recessed doors. Its folded edge
  // returns on both flanks and sits below the darker glazing shoe.
  frame.box(shade,18.99,39.18,5.83,6.43,-3.76,-faceD);
  frame.box(dark,18.97,39.22,5.80,5.90,-3.79,.03-faceD);
  const folded=solid('#c4cdd0',.48);
  // Carry the diagonal cast across the canted landing fascia as it
  // passes under the hall. Match the end of the sunlit glass above.
  folded.emissive.set('#1d2730');
  const sheltered=solid('#596976',.48);
  const shadowAt=y=>19.1+(13.86-y)*hallSunSlope;
  const fasciaStart=18.96,fasciaEnd=39.23;
  // A continuous folded fascia with its lower edge set in over the
  // entrance. The leading face tilts back toward the shaded soffit.
  const nose=(x,y,d)=>frame.point(x,y,d-faceD);
  const profile=[[.03,5.82],[.13,5.92],[.24,6.32]];
  for(let i=1;i<profile.length;i++){
    const [back,lo]=profile[i-1],[front,hi]=profile[i];
    const foot=nose(shadowAt(lo),lo,back),top=nose(shadowAt(hi),hi,front);
    batch.quad(i===1?shade:folded,nose(fasciaStart,lo,back),foot,top,nose(fasciaStart,hi,front));
    batch.quad(i===1?dark:sheltered,foot,nose(fasciaEnd,lo,back),nose(fasciaEnd,hi,front),top);
    for(const x of [fasciaStart,fasciaEnd])
      batch.quad(folded,nose(x,lo,back),nose(x,lo,0),nose(x,hi,0),nose(x,hi,front));
  }
  frame.box(metal,18.95,39.24,6.32,6.39,-faceD,.30-faceD);
  for (const x of [fasciaStart,fasciaEnd-.09]) frame.box(folded,x,x+.09,5.92,6.32,-3.73,-faceD);

  const roof=pitchedCanopy(frame);
  for (const d of posts) {
    frame.box(fascia,-.06,.32,deck,11.64+canopyLift(.13,d),-d-.18,-d+.18);
    roof.box(shade,-.10,.36,11.55,11.81,-d-.21,-d+.21);
  }
  // One west eave from the registration arcade to the last pickup
  // bay. The higher passenger hall runs beyond the drop-off to the quay.
  const coping=solid('#dce6ec',.44);
  coping.emissive.set('#73808b');
  // The west cap reads as one pale metal band over a deep reveal
  // in the Public Works view across the pickup drive.
  const web=fasciaWeb(batch,solid);
  const cap={metal,dark,trim:coping,membrane,web};
  // Use the same roll widths on both wings. The west sheet narrows
  // at the service spine and has a second exposed rim at the light slot.
  const westDeck=membrane.clone();
  westDeck.onBeforeCompile=shader=>{
    shader.uniforms.driveFrame={value:new THREE.Vector4(...frame.origin,frame.tx,frame.tz)};
    shader.vertexShader='uniform vec4 driveFrame; varying vec2 roofUV;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`
        #include <begin_vertex>
        vec2 offset=position.xz-driveFrame.xy;
        roofUV=vec2(dot(offset,driveFrame.zw),dot(offset,vec2(driveFrame.w,-driveFrame.z)));
      `);
    shader.fragmentShader='varying vec2 roofUV;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        vec2 p=roofUV;
        float along=(p.x+.99)/${(hallRight-hallLeft-.52)/12};
        float aa=max(.001,fwidth(along));
        float seam=abs(fract(along+.5)-.5);
        float stripe=(1.-smoothstep(0.,.014+aa,seam))*.014/(aa+.014);
        vec2 slot=max(vec2(${passengerSlot.outer},${passengerSlot.start}.0)-p,
                      p-vec2(${passengerSlot.inner},${passengerSlot.end}.0));
        float lip=min(min(p.x+.99,p.y+1.79),length(max(vec2(0.),slot)));
        float wall=length(max(vec2(0.),vec2(${serviceFace},${-lightWell.back}.0)-p));
        float roll=.044*sin(floor(along)*5.1)-.34*stripe;
        outgoingLight*=(1.+roll*(1.-smoothstep(.17,.58,aa)))
          *(1.-.42*exp(-2.4*lip))*(1.-.39*exp(-.85*wall));
        #include <opaque_fragment>
      `);
  };
  roofEdge(batch,frame,[-1.25,roofStep,-117.8,westFront,11.78,.14],{...cap,membrane:westDeck},true);
  roofEdge(batch,frame,[hallLeft,hallRight,-hallBack,hallFront,13.96,.12],{...cap,membrane:hallDeck});
  frame.box(hallSkin,lightWell.left,lowEnd,12.14,12.20,rear,-3.5);
  frame.box(shade,lowEnd,19.10,12.14,linkHead,rear,-3.5);
  rooflight(batch,frame,plaza,solid,{metal,trim,shade});

  // Continue the pickup roof's metal lining around the plaza corner.
  // Both cantilevers thin towards the rim. The outer beam sits back in
  // shadow behind the silver lip, clear of the corner glazing.
  function overhang(w,left,right,wall,edge,soffit,stations,mitre=0){
    const tip=edge-beamDepth;
    const p=(x,z,h=0)=>w.point(x,soffit+linerRise*(z-wall)/(tip-wall)+h,z);
    const uv=batch.surfaceUVs.get(lining);
    const panels=Math.round((tip-wall)/.52);
    const cuts=[left],back=wall+.12;
    for(const x of stations){
      cuts.push(x);
      for(const u of [-.055,.055])batch.quad(dark,p(x+u,back,-.36),p(x+u,tip,-.14),
        p(x+u,tip),p(x+u,back));
      batch.quad(shade,p(x-.12,back,-.36),p(x+.12,back,-.36),
        p(x+.12,tip,-.14),p(x-.12,tip,-.14));
    }
    cuts.push(right);
    for(let i=1;i<cuts.length;i++){
      const a=cuts[i-1],b=cuts[i];
      // At the quay corner the two slopes meet along a hip.
      const end=mitre>0 && b===right ? b+mitre : b;
      const start=mitre<0 && a===left ? a+mitre : a;
      batch.quad(lining,p(a,wall),p(b,wall),p(end,tip),p(start,tip));
      uv.push(0,0,0,1,panels,1,0,0,panels,1,panels,0);
    }
    for(const x of [left,right]){
      if((mitre>0 && x===right) || (mitre<0 && x===left))continue;
      batch.quad(dark,p(x,wall),p(x,tip),p(x,tip,.27),p(x,wall,.42));
    }
    const nose=soffit+linerRise;
    const from=left+Math.min(0,mitre),to=right+Math.max(0,mitre);
    w.box(dark,from,to,nose-.14,nose+.24,tip,edge);
    w.box(shade,from,to,nose-.18,nose-.14,tip-.06,edge+.02);
    w.box(dark,left,right,soffit-.37,soffit+.42,wall-.04,wall+.16);
  }
  const l=hallLeft+.18,r=hallRight-.18,face=hallFront-edgeInset;
  const frontEdge=-faceD;
  const series=(start,pitch,n)=>Array.from({length:n},(_,i)=>start+i*pitch);
  overhang(frame,l,r,frontEdge,face,hallSoffit,series(19.1,2*bayWidth,9));
  frame.box(ceiling,l,19.1,hallSoffit,14.11,-70.5,frontEdge);
  frame.box(dark,l,l+.24,13.47,14.10,-70.5,frontEdge);
  frame.box(shade,l-.03,l+.27,13.44,13.49,-70.5,frontEdge);

  // The high edge in the berth photograph wraps both faces above
  // the lower boarding link. Fit the estimated rise inside the cap.
  const quay=local(39,0,39,1),north=local(39,eaves.end,38,eaves.end);
  const projection=r-39,returnDepth=hallBack-edgeInset-eaves.end;
  const firstBays=series(faceD+eastSide.length/4,eastSide.length/4,4);
  overhang(quay,faceD,eaves.end,0,projection,hallSoffit,
    firstBays.concat(eaves.berth),returnDepth-beamDepth);
  overhang(north,0,39-l,0,returnDepth,hallSoffit,eaves.north,beamDepth-projection);
  // Fill the outside of the hip where the two perimeter beams butt.
  const hipEdge=-hallBack+edgeInset,hipHeight=hallSoffit+linerRise;
  frame.box(dark,r-beamDepth,r,hipHeight-.14,hipHeight+.24,hipEdge,hipEdge+beamDepth);
  frame.box(shade,r-beamDepth,r+.02,hipHeight-.18,hipHeight-.14,hipEdge-.02,hipEdge+beamDepth);
  overhang(frame,-1.08,roofStep-.17,-.23,1.79,12.29,series(.13,2.48,7));
  // Close the inner return up to the pitched cap behind the header.
  const jamb=roofStep-.17;
  batch.quad(dark,frame.point(jamb,12.04,lightWell.front),roof.point(jamb,11.92,lightWell.front),
    roof.point(jamb,11.92,-.23),frame.point(jamb,12.04,-.23));
  frame.box(dark,-1.07,3.04,12.04,12.52,-.31,-.23);
  // Close the clerestory heads under the pitched overhangs.
  frame.box(shade,3.00,15.09,11.94,12.55,-.42,-.19);
  // Continue the upper lights up the rake of the drive canopy. The
  // panel facing the pickup wall folds down at the end of the crest.
  // Follow the two roof planes so the reveal stays the same depth.
  const crown=(a,b,z,w,taper=false)=>{
    const point=(x,d,h)=>roof.point(x,h,d);
    const strip=(m,lo,hi)=>batch.quad(m,point(a,z,lo),point(b,w,lo),point(b,w,hi),point(a,z,hi));
    const left=frame.point(a,11.53,z),right=frame.point(b,11.53,w);
    batch.triangle(registrationGlass,left,right,point(b,w,11.26));
    if(!taper)batch.triangle(registrationGlass,left,point(b,w,11.26),point(a,z,11.26));
    strip(dark,11.26,11.38);
    strip(metal,11.38,11.42);
    strip(shade,11.42,11.64);
  };
  crown(glassLine,glassLine,spring,-stairFace);
  crown(passengerSlot.outer,glassLine,spring,spring);
  // Close the tapered last light where the eave meets the solid wall.
  const cut=passengerSlot.inner-(passengerSlot.inner-passengerSlot.outer)*.27/canopyLift(passengerSlot.outer,-spring);
  crown(cut,passengerSlot.outer,spring,spring,true);
  batch.quad(shade,frame.point(passengerSlot.inner,11.53,spring),frame.point(cut,11.53,spring),
    roof.point(cut,11.64,spring),roof.point(passengerSlot.inner,11.64,spring));
  frame.box(seal,3.02,3.09,11.50,11.56,spring,-stairFace);
  frame.box(shade,19.04,39.09,13.84,14.10,-faceD-.13,.07-faceD);
  frame.box(shade,19.04,19.19,13.84,14.10,-3.42,-faceD-.12);
  frame.box(shade,38.93,39.08,13.84,14.10,-70.5,-faceD-.12);
  frame.box(inside,13.14,19.1,deck,11.94,-21.8,-21.6);
  frame.box(inside,19.1,31.8,deck,13.52,-21.8,-21.6);
  // Keep the sightline through the upper hall to the quay glazing open.
  frame.box(ceiling,19.12,38.98,6.27,6.44,-21.68,-faceD-.12);
  for(let i=0;i<5;i++){
    const x=THREE.MathUtils.clamp(19.1+i*4*bayWidth,19.34,38.70);
    frame.box(shade,x-.115,x+.115,6.43,13.92,-2.31,-2.05);
    frame.box(trim,x-.18,x+.18,13.25,13.32,-20.8,-faceD-.17);
    frame.box(shade,x-.16,x+.16,13.31,13.66,-20.8,-faceD-.17);
  }
  // Transverse roof girders recede behind the plaza glass, with
  // daylight from the quay picking out the lower steel flanges.
  for(let d=2.18;d<21;d+=3.6){
    frame.box(shade,19.30,38.86,12.94,13.31,-d-.08,-d+.08);
    frame.box(metal,19.30,38.86,12.90,12.96,-d-.16,-d+.16);
  }
  frame.box(ceiling,15.2,38,5.6,5.82,-21.6,-5);
  for(let x=16.35;x<39;x+=3.75){
    frame.box(dark,x-.103,x+.103,deck,x<19.1?12.02:13.49,-9.50,-9.18);
  }
  for(let d=4.5;d<20;d+=3.6){
    frame.box(shade,37.82,38.03,6.2,13.7,-d-.10,-d+.10);
    frame.box(dark,36.88,37.92,10.93,11.10,-d-.08,-d+.08);
  }
  // Folded soffit returns to the door plane across the full width.
  frame.box(shade,19.03,39.1,5.765,5.82,-3.47,.03-faceD);
  for(let i=1;i<8;i++){
    const x=18.96+20.27*i/8;
    frame.box(dark,x-.023,x+.023,5.754,5.78,-3.45,.02-faceD);
  }
  plazaDoors(frame,deck,{sidingMetal,shade,dark,metal,doorGlass,clamp,ceiling,seal});
  // The screen in front of registration uses a coarser ribbed finish
  // than the service wings. Wrap the courses around the short ends.
  const screen=sidingMetal.clone();
  screen.map=ribs.clone();screen.map.repeat.y=9.4;screen.map.needsUpdate=true;
  screen.color.set('#e0e4e8');
  screen.emissive.set('#4a5059');
  // Broad aluminum returns around the screen. Give each horizontal
  // fold a light and a shaded face, filtering back to the metal colour
  // as the corrugation drops below a pixel across the lawn.
  screen.onBeforeCompile=shader=>{
    shader.vertexShader='varying float screenY;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n screenY=position.y;');
    shader.fragmentShader='varying float screenY;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        float course=screenY*9.4;
        float rib=cos(course*6.283185);
        float resolved=1.-smoothstep(.27,.65,fwidth(course));
        // Keep the wider panel courses legible across the lawn.
        float seam=mod(screenY-1.06+.46,.92)-.46;
        float aa=max(.004,fwidth(screenY));
        float joint=1.-smoothstep(.01,.01+aa,abs(seam));
        float lip=1.-smoothstep(.02,.02+aa,abs(seam-.048));
        outgoingLight*=1.+resolved*(.19*rib-.13*max(0.,-rib))
                       +(.18*lip-.42*joint)*(.04/(.04+aa));
        outgoingLight*=.67+.33*smoothstep(1.06,1.5,screenY);
        #include <opaque_fragment>
      `);
  };
  // Keep the full screen in front of the registration glass (d=.25).
  // Return just the exposed end to the link beyond the public floor.
  frame.box(screen,8.1,18.3,deck,5.53,-.18,.57);
  frame.box(screen,15.08,18.3,deck,5.53,-.92,-.18);
  frame.box(metal,8.07,18.33,5.53,5.60,-.20,.59);
  frame.box(metal,15.08,18.33,5.53,5.60,-.96,-.20);
  for(const x of [8.26,9.06,17.76,18.15])frame.box(clamp,x-.024,x+.024,deck,5.53,.57,.588);
  facadeLettering(parent,frame,'PIER',14.07,4.24,.60,1.54,.62,'#144778','Arial');
  facadeLettering(parent,frame,'27',16.37,3.71,.61,3.47,2.95,'#134c91','Arial');
  flaxBed(batch,frame,solid,deck);
}
