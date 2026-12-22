import * as THREE from 'three';
import { pierPoint } from './PierOne.js';
import { turned, beam } from './WaterfrontFixtures.js';

// Port of SF, June 2024, slide 17 and Esri World Imagery. The monitor
// follows the shed axis even where the footprint steps in. Stations are
// metres from the waterfront datum. Rack pitch and vent heights estimated.
const ridge = v => -539.9 + .0162 * (v - 19.15);
const at = (u,v,h) => {
  const [x,z] = pierPoint([u,v]);
  return [x,h,z];
};

function photovoltaicFinish() {
  // A single repeat covers one module. Filter the cell grid at grazing
  // angles instead of tessellating thousands of individual panels.
  const n=128, pixels=new Uint8Array(n*n*4);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const edge=x<2 || y===0;
    const tint=edge ? 62 : (x%16===0 || y%8===0 ? 12 : 0);
    pixels.set([36+tint,54+tint,86+tint,255],4*(y*n+x));
  }
  const map=new THREE.DataTexture(pixels,n,n);
  map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.repeat.set(1/1.03,1/1.83);
  const [x,z]=pierPoint([0,0]), [a,b]=pierPoint([.0162,1]);
  map.rotation=-Math.atan2(a-x,z-b);
  map.generateMipmaps=true;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.anisotropy=4;
  map.needsUpdate=true;
  const mat=new THREE.MeshStandardMaterial({map,roughness:.34,metalness:.14,side:THREE.DoubleSide});
  mat.userData.groundTiling=true;
  return mat;
}

export function buildPier15Roof(batch,wall,m){
  const solar=photovoltaicFinish();
  const sheet=m.roof.clone();
  sheet.color.set('#b6bab7');
  const glass=m.industrial.clone();
  glass.color.set('#426778');
  glass.emissive.set('#183647');
  const axis=wall(pierPoint([0,0]),pierPoint([1,0]));
  const block=(mat,a,b,v,w,lo,hi)=>axis.box(mat,a,b,lo,hi,-w,-v);
  // Each bank has a shallow dark return. Widths are constant in metres,
  // including where a narrower bay continues past a roof setback.
  function bank(a,b,v,w,height,tilt=0){
    const p=(x,d,h)=>at(x+ridge(d),d,height(x)+h+tilt*(b-x));
    const corners=[[a,v],[b,v],[b,w],[a,w]];
    const top=corners.map(([x,d])=>p(x,d,.13));
    batch.quad(solar,...top);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      batch.quad(m.sash,top[j],top[i],p(...corners[i],.015),p(...corners[j],.015));
    }
  }

  // Behind the arch the two lower flat roofs return to the shed.
  // Close the short gap between the street pavilion and the raised gable.
  block(m.stucco,-548.25,-531.31,15.43,19.18,7.43,8.53);
  block(m.trim,-548.25,-531.31,15.44,15.66,8.53,8.76);
  block(m.stucco,-555.63,-548.25,15.85,19.18,7.43,8.51);
  for(const [a,b,d] of [[-565.45,-548.3,15.52],[-531.3,-510.46,18.68]]){
    block(m.stucco,a,b,d-.12,d,7.4,8.53);
    block(m.trim,a,b,d-.16,d+.02,8.53,8.71);
  }
  const flat=()=>8.51;
  bank(-24.3,-9.7,9.15,14.94,flat);
  bank(9.4,27.5,8.82,15.74,flat);
  bank(9.4,22.85,15.84,18.13,flat);

  // Run the skirts up to the clerestory. Break the surfaces at each
  // plan corner instead of stretching the PV grid diagonally across it.
  const stations=[
    [19.15,-555.64,-516.22],[36.89,-555.95,-516.04],
    [37,-564.32,-523.67],[48.69,-564.12,-520],[58.35,-563.96,-518.11],
    [219.36,-561.28,-515.50],[231.03,-561.10,-515.31],
    [231.15,-552.67,-515.31],[258.2,-552.29,-514.87],
  ];
  // In the Port south view the three-window service block stands
  // above the sloping freight eave. Level the last part of the skirt
  // where it meets the flat return and step down on the diagonal.
  const serviceStart=13.35;
  const cap=x=>10.16-.57*Math.abs(x)/5.35;
  const skirt=x=>8.53-(Math.abs(x)-5.35)*.050;
  const serviceTop=skirt(serviceStart);
  for(const sign of [-1,1]){
    const edge=sign<0?1:2;
    const point=(s,x)=>at(ridge(s[0])+x,s[0],skirt(x));
    const outside=s=>point(s,s[edge]-ridge(s[0]));
    const inside=s=>point(s,sign*5.35);
    for(let i=1;i<stations.length;i++){
      const a=stations[i-1],b=stations[i];
      const bottom=s=>at(s[edge],s[0],7.47);
      if(sign>0 && i===1){
        const fold=s=>point(s,serviceStart);
        const rim=s=>at(s[edge],s[0],serviceTop);
        batch.quad(sheet,inside(a),inside(b),fold(b),fold(a));
        batch.quad(sheet,fold(a),fold(b),rim(b),rim(a));
        batch.quad(m.precast,bottom(a),bottom(b),rim(b),rim(a));
        // Close the short drop at both ends of the raised roof.
        for(const s of [a,b])batch.triangle(m.precast,fold(s),rim(s),outside(s));
      }else{
        batch.quad(sheet,inside(a),inside(b),outside(b),outside(a));
        batch.quad(m.precast,bottom(a),bottom(b),outside(b),outside(a));
      }
    }
    const first=stations[0],last=stations.at(-1);
    const foot=x=>at(ridge(first[0])+x,first[0],7.47);
    const e=5.35*sign;
    batch.quad(m.precast,foot(first[edge]-ridge(first[0])),foot(e),inside(first),outside(first));
    batch.quad(m.precast,foot(e),foot(0),at(ridge(first[0]),first[0],cap(0)),at(ridge(first[0])+e,first[0],cap(e)));
    const p=(v,x,h)=>at(ridge(v)+sign*x,v,h);
    const ribbon=(mat,x,y,x2,y2)=>batch.quad(mat,p(19.15,x,y),p(258.2,x,y),p(258.2,x2,y2),p(19.15,x2,y2));
    ribbon(glass,5.35,8.53,5.35,9.59);
    for(let v=19.15;v<258.1;v+=1.24){
      batch.quad(m.sash,p(v,5.37,8.53),p(v+.08,5.37,8.53),p(v+.08,5.37,9.59),p(v,5.37,9.59));
    }
    ribbon(m.sash,5.38,8.53,5.38,8.65);
    ribbon(m.sash,5.35,9.49,5.65,9.49);
    ribbon(m.reveal,5.65,9.49,5.65,cap(5.65));
    ribbon(sheet,5.65,cap(5.65),0,cap(0));
    // Carry the two rakes over the skew bay wall. The outer wall
    // runs from v=258.20 to 258.65, beyond the last square roof cut.
    const end=(x,h)=>{
      const u=ridge(last[0])+sign*x;
      return at(u,last[0]+(last[2]-u)*.45/(last[2]-last[1]),h);
    };
    const width=Math.abs(last[edge]-ridge(last[0]));
    for(const [a,b,slope] of [[0,5.35,cap],[5.35,width,skirt]]){
      const A=end(a,slope(a)), B=end(b,slope(b));
      batch.quad(m.precast,end(a,7.47),end(b,7.47),B,A);
      const start=p(last[0],a,slope(a)),stop=p(last[0],b,slope(b));
      batch.triangle(sheet,start,B,A);
      if(b!==width || sign<0)batch.triangle(sheet,start,stop,B);
      beam(batch,m.roof,A,B,.135);
    }
    const upper=end(5.35,cap(5.35)),lower=end(5.35,skirt(5.35));
    batch.quad(glass,p(last[0],5.35,8.53),lower,upper,p(last[0],5.35,9.59));
    beam(batch,m.roof,upper,lower,.13);
    if(sign<0)batch.quad(m.precast,outside(last),end(width,skirt(width)),
      end(width,7.47),p(last[0],width,7.47));
  }

  // Panel fields on the water side. The outer north row tilts up
  // toward the lagoon in the NorCal Aerial Vision view from Pier 17.
  const breaks=[55,91.5,128,164.5,201,237.5];
  const runs=[19.15,...breaks,258.2];
  for(let i=1;i<runs.length;i++){
    const v=runs[i-1]+.43,w=runs[i]-.43;
    bank(-14.2,-6.84,v,w,skirt);
    if(i===1){
      bank(6.8,serviceStart-.035,v,36.28,skirt);
      bank(serviceStart+.035,22.45,v,36.28,()=>serviceTop);
      bank(6.8,14.88,37.56,w,skirt);
      bank(15.04,18.65,48.3,w,skirt);
    }else{
      // The long south edge is only about 21.15 m from the axis.
      // Leave a light strip of roof inside the gutter, including at
      // the shoulder where the wall is still tapering out to full width.
      bank(6.8,18.65,v,w,skirt);
      bank(18.79,20.42,Math.max(59,v),w,skirt);
    }
    const near=Math.max(40.3,v),far=Math.min(w,230.3);
    if(near<far){
      bank(-22.8,-15.92,near,far,skirt);
      for(let d=near;d<far;d+=5.2)bank(-24.43,-22.88,d,Math.min(far,d+5.02),skirt,.23);
    }
  }
  // Stepped clearances around extract fans along the crown.
  const vents=[32.6,...breaks];
  for(const sign of [-1,1]){
    for(const [x,y,gap] of [[.24,1.94,4.15],[2.06,4.32,1.96],[4.45,5.11,.32]]){
      let start=20.1;
      for(const d of [...vents,257.55+gap]){
        bank(sign<0?-y:x,sign<0?-x:y,start,d-gap,cap);
        start=d+gap;
      }
    }
  }
  for(const v of vents){
    const [x,z]=pierPoint([ridge(v),v]);
    turned(batch,m.reveal,x,z,[[10.04,.84],[10.39,.84],[10.42,.54],[10.88,.54]],12);
    turned(batch,m.trim,x,z,[[10.84,.78],[10.99,.78],[11.16,.12],[11.16,0]],12);
  }
}
