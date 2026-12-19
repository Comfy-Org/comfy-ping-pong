import * as THREE from 'three';

// DataSF Parking Meters, post IDs 658-02003 and 658-02004. Coordinates
// use the same local street transform as the lobby. Faces point inland.
// MacKay Tango envelope: 315 mm wide, 349 mm deep, 1359 mm high.
export const SPEAR_PAY_STATIONS = [
  { id:'658-02003', x:23.2, z:14.7, yaw:Math.PI },
  { id:'658-02004', x:45.15, z:31.1, yaw:0 },
];

// The east cabinet is offset 0.65 m along the curb to clear the existing tree well.
export function spearPayStations(environment) {
  const group=new THREE.Group();
  const finish=(color,roughness,metalness)=>new THREE.MeshStandardMaterial({color,roughness,metalness,envMap:environment});
  const cabinet=finish('#404342',.55,.34), door=finish('#515450',.50,.39);
  const gasket=finish('#232625',.78,.04), trim=finish('#999d99',.46,.58);
  const solar=finish('#283643',.29,.36);
  const map=new THREE.TextureLoader().load(new URL('./textures/spear-pay-station.webp',import.meta.url).href);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  const face=new THREE.MeshStandardMaterial({map,roughness:.53,metalness:.20,envMap:environment});

  const footprint=new THREE.Shape();
  footprint.moveTo(-.1575,.154);
  footprint.lineTo(-.1575,-.045);
  footprint.bezierCurveTo(-.1575,-.226,.1575,-.226,.1575,-.045);
  footprint.lineTo(.1575,.154);
  footprint.closePath();
  const body=new THREE.ExtrudeGeometry(footprint,{depth:1.338,bevelEnabled:false,curveSegments:12});
  body.rotateX(-Math.PI/2);
  body.rotateY(Math.PI);

  for(const {id,x,z,yaw} of SPEAR_PAY_STATIONS){
    const unit=new THREE.Group();
    unit.position.set(x,0,z);unit.rotation.y=yaw;group.add(unit);
    function part(geometry,material,px,py,pz){
      const mesh=new THREE.Mesh(geometry,material);
      mesh.position.set(px,py,pz);unit.add(mesh);return mesh;
    }
    function box(w,h,d,m,px,py,pz){return part(new THREE.BoxGeometry(w,h,d),m,px,py,pz);}
    part(body,cabinet,0,.008,0).castShadow=true;
    for(const [y,h] of [[.217,.267],[.565,.342]]){
      box(.267,h,.005,gasket,0,y,.156);
      box(.258,h-.009,.005,door,0,y,.160);
      part(new THREE.CircleGeometry(.004,8),trim,0,y+.035,.163);
    }
    const bezel=box(.312,.483,.024,gasket,0,1.065,.164);
    bezel.castShadow=true;
    part(new THREE.PlaneGeometry(.305,.474),face,0,1.065,.177);
    // Payment readers protrude far enough to reveal their side walls at a
    // walking angle. Their fronts reuse the matching rectangles of the artwork.
    function reader(left,top,right,bottom,depth){
      const w=(right-left)*.305/384,h=(bottom-top)*.474/552;
      const px=((left+right)/768-.5)*.305,py=1.065+(.5-(top+bottom)/1104)*.474;
      box(w,h,depth,gasket,px,py,.177+depth/2);
      const front=new THREE.PlaneGeometry(w,h),uv=front.attributes.uv;
      for(let i=0;i<uv.count;i++){
        uv.setXY(i,(left+uv.getX(i)*(right-left))/384,1-(bottom-uv.getY(i)*(bottom-top))/552);
      }
      part(front,face,px,py,.1773+depth);
    }
    reader(38,343,123,451,.016);
    reader(163,349,200,392,.005);
    reader(246,343,328,379,.012);
    box(.114,.006,.008,gasket,-.068,1.065+(.5-109/552)*.474,.181);
    const panel=box(.281,.012,.238,solar,0,1.344,-.015);
    panel.rotation.x=.055;
    for(const offset of [-.066,0,.066]){
      const line=box(.001,.002,.233,trim,offset,1.351,-.015);
      line.rotation.x=.055;
    }
    // The rear decal wraps the rounded shell. The post ID is station-specific.
    const canvas=document.createElement('canvas');canvas.width=192;canvas.height=288;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#30322e';ctx.fillRect(0,0,192,288);
    ctx.fillStyle='#eeeee7';ctx.fillRect(3,9,186,60);
    ctx.fillStyle='#292d2f';ctx.font='bold 16px sans-serif';ctx.fillText('License plate required',8,44);
    ctx.fillStyle='#78a13d';ctx.fillRect(3,74,186,134);
    ctx.fillStyle='#fff';ctx.textAlign='center';ctx.font='bold 22px sans-serif';
    ctx.fillText('Park & Pay',96,120);ctx.fillText('paybyphone',96,154);
    ctx.font='14px sans-serif';ctx.fillText('SFMTA',96,188);ctx.fillText('Station',96,235);
    ctx.font='bold 22px sans-serif';ctx.fillText(id,96,267);
    const decal=new THREE.CanvasTexture(canvas);decal.colorSpace=THREE.SRGBColorSpace;
    const rear=new THREE.PlaneGeometry(.192,.265,12,1);
    const positions=rear.attributes.position;
    // Use the body curve itself so the printed label hugs the cabinet.
    const curve=footprint.curves[1];
    for(let i=0;i<positions.count;i++){
      const t=.5+positions.getX(i)/.192*.42,pt=curve.getPoint(t);
      positions.setXYZ(i,-pt.x,positions.getY(i),pt.y-.0015);
    }
    rear.computeVertexNormals();
    part(rear,new THREE.MeshStandardMaterial({map:decal,side:THREE.DoubleSide,roughness:.66}),0,1.06,0);
  }
  return group;
}
