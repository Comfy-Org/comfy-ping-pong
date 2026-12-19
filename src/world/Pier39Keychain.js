// Building O, OSM 128240136. The pier leasing plan locates O-03 on its
// lower concourse face. Bay widths and sign dimensions are photo estimates.
import {Font} from 'three/examples/jsm/loaders/FontLoader.js';
import {TextGeometry} from 'three/examples/jsm/geometries/TextGeometry.js';
import typeface from 'three/examples/fonts/helvetiker_bold.typeface.json';
import {printedDisplay} from './ShopFixtures.js';
import {beam} from './WaterfrontFixtures.js';

function signArtwork(){
  const canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=512;
  const ctx=canvas.getContext('2d');
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillStyle='#bb3429';ctx.font='italic 82px Georgia';
  ctx.fillText('San',512,93);ctx.fillText('Francisco',520,357);
  return canvas;
}

// Scale the outlined glyphs into the sign frame. Caps and returns share the
// waterfront batch, so the lettering gains real depth without per-letter meshes.
function raisedLetters(batch,frame,font,text,x,y,depth,width,height,thickness,cap,edge){
  const geometry=new TextGeometry(text,{font,size:1,depth:thickness,bevelEnabled:false,curveSegments:3});
  geometry.computeBoundingBox();
  const {min,max}=geometry.boundingBox, vertices=geometry.attributes.position;
  function vertex(i){
    const u=(vertices.getX(i)-min.x)/(max.x-min.x)-.5;
    const v=(vertices.getY(i)-min.y)/(max.y-min.y)-.5;
    return frame.point(x+u*width,y+v*height,depth+vertices.getZ(i));
  }
  for(let i=0;i<vertices.count;i+=3){
    const face=vertices.getZ(i)+vertices.getZ(i+1)+vertices.getZ(i+2)>thickness*2.99;
    batch.triangle(face?cap:edge,vertex(i),vertex(i+1),vertex(i+2));
  }
  geometry.dispose();
}

export function buildKeychainFrontage(batch,parent,wall,point,solid,glazing){
  const footprint=[[33.32,28.77],[8.57,28.67],[8.64,17.43],[20.47,17.47],
    [20.48,16.06],[33.38,16.10]];
  const shell=footprint.map(([u,d])=>point(u,d));
  const blue=solid('#92aeb9'),blueSeam=solid('#758997'),white=solid('#dfddd6');
  const navy=solid('#415462'),roof=solid('#53555a'),shadow=solid('#534637');
  const gold=solid('#f5b746'),bronze=solid('#a07526'),red=solid('#e42c32');
  for(const m of [blue,blueSeam,white,gold,bronze,red])m.emissive.copy(m.color).multiplyScalar(.42);
  batch.floor(roof,shell,7.04);
  for(let i=0;i<shell.length;i++){
    const side=wall(shell[i],shell[(i+1)%shell.length]);
    if(i===4){
      side.panel(blue,0,side.length,2.73,7.03);
    }else side.panel(blue,0,side.length,.075,7.03);
  }
  // Facing the concourse, left in the photograph is toward the bay end.
  const front=wall(shell[5],shell[4]);
  const p=(x,y,d)=>front.point(x,y,d);
  for(let x=.08;x<front.length;x+=.28)
    front.box(blueSeam,x,x+.012,2.73,7.02,-.008,.016);
  front.box(white,0,front.length,6.96,7.09,-.16,.12);
  const center=7.61;
  for(const x of [1.78,4.66,9.99,12.05]){
    front.box(white,x-.55,x+.55,5.20,6.46,.016,.079);
    front.panel(glazing,x-.47,x+.47,5.28,6.38,.082);
    front.box(white,x-.025,x+.025,5.27,6.39,.083,.115);
    front.box(white,x-.61,x+.61,5.16,5.24,.01,.14);
  }
  const displayGlass=glazing.clone();displayGlass.transparent=true;displayGlass.depthWrite=false;displayGlass.opacity=.28;
  const displayMetal=solid('#afaba0',.33),brightEnamel=[red,gold,blue,white];
  for(const [a,b] of [[.16,4.99],[5.10,10.26],[10.37,12.76]]){
    front.box(white,a,b,.1,.27,-.9,.13);
    front.panel(shadow,a,b,.22,2.61,-.88);
    front.box(white,a-.025,a+.065,.22,2.66,-.91,.14);
    front.box(white,b-.065,b+.025,.22,2.66,-.91,.14);
    if(a===5.10){
      for(const start of [a+.28,b-1.38]){
        front.box(shadow,start,start+1.1,.27,1.96,-.66,-.57);
        for(let row=0;row<5;row++)for(let col=0;col<8;col++){
          const x=start+.09+col*.133,y=.7+row*.247;
          front.box(displayMetal,x-.01,x+.01,y,y+.074,-.57,-.522);
          front.box(brightEnamel[(col+row*3)%4],x-.035,x+.035,y-.084,y,-.55,-.518);
        }
      }
    }
    const panes=Math.ceil((b-a)/1.21),bay=(b-a-.16)/panes;
    for(let j=0;j<panes;j++){
      const x=a+.08+j*bay;
      front.panel(a===5.10?displayGlass:glazing,x+.032,x+bay-.032,.29,2.54,.153);
      front.box(white,x-.023,x+.023,.22,2.58,.14,.20);
    }
    front.box(white,a-.035,b+.035,2.61,2.69,.04,.21);
    front.box(white,a-.072,b+.072,2.68,2.76,.02,.27);
  }
  front.box(blueSeam,center-1.676,center+1.73,2.754,4.652,.017,.065);
  front.box(white,center-1.67,center+1.70,2.77,4.64,.02,.11);
  function ellipse(x,y,rx,ry,d,thickness,face,edge,opening=0){
    const at=(a,scale,z)=>p(x+rx*scale*Math.cos(a),y+ry*scale*Math.sin(a),z);
    for(let j=0;j<48;j++){
      const a=j*Math.PI/24,b=(j+1)*Math.PI/24,z=d+thickness;
      batch.quad(edge,at(a,1,d),at(b,1,d),at(b,1,z),at(a,1,z));
      if(opening){
        batch.quad(face,at(a,opening,z),at(a,1,z),at(b,1,z),at(b,opening,z));
        batch.quad(edge,at(a,opening,z),at(b,opening,z),at(b,opening,d),at(a,opening,d));
      }else batch.triangle(face,p(x,y,z),at(a,1,z),at(b,1,z));
    }
  }
  ellipse(center,3.80,1.46,.77,.125,.088,gold,bronze);
  const signs=printedDisplay(parent,signArtwork(),1,1,'Keychain Store fascia lettering',.15);
  signs.add(front,center-1.54,2.92,.220,3.08,1.48,0);signs.finish();
  const font=new Font(typeface),redEdge=solid('#8f1824');
  raisedLetters(batch,front,font,'KEYCHAIN',center,3.89,.218,2.25,.43,.047,red,redEdge);
  raisedLetters(batch,front,font,'“YOUR KEY TO THE CITY”',center,3.005,.191,2.75,.135,.027,red,redEdge);
  // The smaller key and separate coupling ring sit proud of the blue boards.
  const bow=center-2.02;
  beam(batch,bronze,p(bow,3.52,.154),p(bow-.86,3.00,.154),.10);
  for(let j=0;j<3;j++)beam(batch,gold,p(bow-.61-j*.095,3.15-j*.055,.167),
    p(bow-.57-j*.095,3.04-j*.055,.167),.083);
  ellipse(bow,3.54,.24,.28,.13,.085,gold,bronze);
  raisedLetters(batch,front,font,'SF',bow,3.51,.216,.24,.20,.012,red,redEdge);
  ellipse(center-1.59,3.77,.14,.15,.15,.078,gold,bronze,.61);
  beam(batch,red,p(bow-.025,3.59,.22),p(center-1.60,3.77,.22),.039);
  // The neck of each painted lamp curls out over the sign before turning down.
  for(const x of [center-.96,center+.95]){
    const path=[[4.67,.09],[4.68,.18],[4.79,.24],[4.87,.34],[4.89,.45],[4.85,.54],[4.76,.59]];
    for(let i=1;i<path.length;i++)beam(batch,white,p(x,...path[i-1]),p(x,...path[i]),.027);
    beam(batch,white,p(x,4.78,.59),p(x,4.70,.62),.083);
  }
  const timber=solid('#745035');
  front.box(timber,.12,4.02,3.53,3.79,-.05,.65);
  for(const x of [.25,3.82])beam(batch,timber,p(x,3.03,.03),p(x,3.56,.59),.11);
  front.box(navy,0,front.length,.076,.16,.01,.17);
}
