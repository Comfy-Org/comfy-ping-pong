// Muni 1008, a double-ended St Louis PCC. Market Street Railway's roster gives
// 50 ft 5 in × 9 ft × 10 ft 1 in. The pole and fittings sit above the roof.
import * as THREE from 'three';
import { vehicleShadowTexture } from '../vehicles/VehicleShadow.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const halfSide = 6.05;
const halfLength = 7.684;
const halfBreadth = 1.372;

function paintPanel(end) {
  const canvas = document.createElement('canvas');
  canvas.width = end ? 512 : 2048;
  canvas.height = 512;
  const c = canvas.getContext('2d');
  const span = end ? 4.6 : 2 * halfSide;
  c.scale(canvas.width / span, -canvas.height / 3.1);
  c.translate(span / 2, -3.1);
  const cream = '#f5e4b3', green = '#186847';
  c.fillStyle = end ? cream : green;
  c.fillRect(-span / 2, 0, span, 3.1);
  function stripe(y, h, color) {
    c.fillStyle = color;
    c.fillRect(-span / 2, y, span, h);
  }
  function label(text, x, y, size, color) {
    c.save();
    c.translate(x, y);
    c.scale(1, -1);
    c.fillStyle = color;
    c.textAlign = 'center';
    c.font = 'bold ' + size + 'px sans-serif';
    c.fillText(text, 0, 0);
    c.restore();
  }
  function pane(x, y, w, h) {
    c.fillStyle = '#303c39';
    c.beginPath(); c.roundRect(x, y, w, h, .035); c.fill();
    c.save();
    c.globalCompositeOperation = 'destination-out';
    c.beginPath(); c.roundRect(x + .022, y + .025, w - .044, h - .05, .025); c.fill();
    c.restore();
  }
  stripe(2.59, .17, cream);
  stripe(2.76, .34, green);
  if (end) {
    stripe(1.50, 1.09, green);
    for (const x of [-2.23, -1.18, .025, 1.21]) pane(x, 1.57, x === -1.18 || x === .025 ? 1.15 : 1, .79);
    c.fillStyle = '#202825'; c.fillRect(-.65, 2.43, 1.3, .27);
    label('F MARKET', 0, 2.455, .205, '#ffefd0');
    label('1008', 0, 1.28, .14, '#514f3f');
    stripe(.58, .10, '#a4a7a2');
  } else {
    stripe(1.53, .047, cream);
    for (const side of [-1, 1]) {
      c.save(); c.scale(side, 1);
      // Cream feathers grow out of the door panel on both ends.
      c.fillStyle = cream;
      c.beginPath(); c.moveTo(6.05, .30); c.lineTo(4.89, .30);
      c.quadraticCurveTo(4.67, .88, 4.48, .90);
      for (const [x,y] of [[4.08,.90],[3.91,.99],[4.49,.99],[4.42,1.06],[3.58,1.06],
        [3.41,1.17],[4.31,1.17],[4.23,1.24],[3.13,1.24],[2.94,1.37],[4.15,1.37],
        [4.1,1.425],[2.67,1.425],[2.46,1.50],[6.05,1.50]]) c.lineTo(x,y);
      c.closePath(); c.fill();
      for(let leaf=0; leaf<4; leaf++) {
        const x=4.84+.305*leaf;
        c.fillStyle='#3f4641'; c.fillRect(x,.34,.025,2.21);
        pane(x+.045,1.61,.225,.83); pane(x+.053,.69,.205,.29);
        pane(x+.053,.44,.205,.16);
      }
      c.restore();
    }
    const bay = 9.65 / 10;
    for(let i=0;i<10;i++) {
      const x=-4.825+i*bay+.048;
      pane(x,1.63,bay-.096,.85);
      c.fillStyle='#63716c'; c.fillRect(x,2.16,bay-.096,.023);
    }
    c.fillStyle='#222d29'; c.fillRect(4.00,2.19,.67,.22);
    label('F MARKET',4.335,2.225,.13,'#f0ead7');
    for(const x of [-4.6,4.6]) label('1008',x,1.30,.14,'#615c46');
    // Scalloped skirting clears each truck in a side elevation.
    c.save(); c.globalCompositeOperation='destination-out';
    for(const x of [-4.48,4.48]) {
      c.beginPath(); c.roundRect(x-1.22,-.34,2.44,.91,.23); c.fill();
    }
    c.restore();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return new THREE.MeshStandardMaterial({map, alphaTest:.55, roughness:.42, side:THREE.DoubleSide});
}

// Loft the two curved ends and straight sides through the skirt, belt, and
// roof. End windows follow the shell as it draws inward above the belt.
function shell(end, sign, rings, material, left=-halfSide, right=halfSide) {
  const positions=[], uvs=[], indices=[];
  const steps=end?24:1;
  for(const [y,width,length] of rings) {
    for(let i=0;i<=steps;i++) {
      const t=i/steps, a=Math.PI*t;
      const x=end ? halfSide+Math.sin(a)*(length-halfSide) : left+(right-left)*t;
      const z=end ? Math.cos(a)*width : width;
      positions.push(-sign*x,y,-sign*z);
      uvs.push(end?t:(x+halfSide)/(2*halfSide),y/3.1);
    }
  }
  for(let j=1;j<rings.length;j++)for(let i=0;i<steps;i++){
    const a=(j-1)*(steps+1)+i,b=a+steps+1;
    indices.push(a,a+1,b,b,a+1,b+1);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  geometry.setIndex(indices); geometry.computeVertexNormals();
  return new THREE.Mesh(geometry,material);
}

export class PccStreetcar extends THREE.Group {
  constructor(glass) {
    super();
    this.folds=[];
    this.name = 'Muni PCC 1008';
    const sidePaint=paintPanel(false), nosePaint=paintPanel(true);
    for(const enamel of [sidePaint,nosePaint]){
      enamel.envMap=glass.envMap;
      enamel.envMapIntensity=.24;
      enamel.metalness=.10;
    }
    const finish=(color,roughness=.64)=>new THREE.MeshStandardMaterial({color,roughness,side:THREE.DoubleSide});
    const roof=finish('#276c49',.42),metal=finish('#4b514c'),rubber=finish('#302f29');
    const seats=finish('#775646'),floor=finish('#645b4c'),chrome=finish('#b9b9aa',.32);
    const lamp=new THREE.MeshBasicMaterial({color:'#f8e9b4'});
    const pieces=new Map();
    function part(mat,geo,x,y,z,rotation) {
      if(rotation)geo.applyQuaternion(rotation);
      geo.translate(x,y,z);
      if(!pieces.has(mat))pieces.set(mat,[]);
      pieces.get(mat).push(geo);
    }
    function box(mat,x,y,z,w,h,d){ part(mat,new THREE.BoxGeometry(w,h,d),x,y,z); }
    function rod(mat,from,to,r) {
      const a=new THREE.Vector3(...from),b=new THREE.Vector3(...to),delta=b.clone().sub(a);
      const rotation=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),delta.clone().normalize());
      const mid=a.add(b).multiplyScalar(.5);
      part(mat,new THREE.CylinderGeometry(r,r,delta.length(),12),mid.x,mid.y,mid.z,rotation);
    }
    const sideRings=[[.30,1.24,7.40],[.57,1.30,7.58],[1.48,halfBreadth,halfLength],
      [1.58,halfBreadth,halfLength],[2.53,1.29,7.23],[2.77,1.25,7.17]];
    for(const end of [false,true])for(const sign of [1,-1]) {
      const paneRings=[[.43,1.247,7.36],[1.54,1.34,7.64],[2.55,1.265,7.20]];
      if(!end && sign===-1){
        // Each two-leaf pair pivots inwards at its jamb. Keep glass attached
        // to each leaf so the openings actually clear during a stop.
        this.add(shell(false,sign,sideRings,sidePaint,-4.84,4.84));
        this.add(shell(false,sign,paneRings,glass,-4.84,4.84));
        const width=(halfSide-4.84)/4;
        for(const side of [-1,1]){
          const low=side<0?-halfSide:4.84;
          this.add(shell(false,sign,sideRings.slice(-2),sidePaint,low,low+4*width));
          for(const joint of [1,-1]){
            const jamb=joint>0?low:low+4*width;
            const base=new THREE.Group(),hinge=new THREE.Group();
            base.position.set(jamb,0,1.30);
            hinge.position.x=joint*width;
            base.add(hinge);
            this.add(base);
            for(const [index,pivot] of [base,hinge].entries()){
              const x0=jamb+joint*index*width,x1=x0+joint*width;
              for(const [profile,material] of [[sideRings.slice(0,-1),sidePaint],[paneRings,glass]]){
                const panel=shell(false,sign,profile,material,Math.min(x0,x1),Math.max(x0,x1));
                panel.geometry.translate(-x0,0,-1.30);
                pivot.add(panel);
              }
            }
            this.folds.push({base,hinge,joint});
          }
          box(floor,low+2*width,.33,.99,4*width,.13,.73);
          box(floor,low+2*width,.55,.65,4*width,.14,.36);
        }
      } else {
        this.add(shell(end,sign,sideRings,end?nosePaint:sidePaint));
        this.add(shell(end,sign,paneRings,glass));
      }
      this.add(shell(end,sign,[[2.766,1.25,7.17],[2.84,1.18,7.12],[2.99,.91,6.92],
        [3.065,.48,6.61],[3.073,0,6.09]],roof));
    }
    box(floor,0,.78,0,9.68,.18,2.44);
    for(const side of [-1,1])box(floor,side*5.93,.78,-.33,2.18,.18,1.78);
    box(metal,6.68,1.41,-.40,.47,.34,1.06);
    box(seats,5.97,1.25,-.45,.53,.15,.51);
    box(seats,5.71,1.52,-.45,.11,.52,.51);
    // The operator sits on the left, opposite the leading entrance.
    const coat=finish('#3d4d56'),skin=finish('#af8871');
    part(coat,new THREE.SphereGeometry(1,12,10).scale(.16,.31,.235),5.99,1.62,-.45);
    part(skin,new THREE.SphereGeometry(1,14,12).scale(.115,.146,.116),6.02,2.00,-.45);
    part(rubber,new THREE.SphereGeometry(1,12,8).scale(.124,.072,.123),6.015,2.10,-.45);
    for(const side of [-1,1])rod(coat,[6.04,1.80,-.45+side*.196],[6.33,1.53,-.45+side*.18],.063);
    for(const z of [-.60,.60])rod(chrome,[-4.74,2.48,z],[4.74,2.48,z],.022);
    box(metal,0,.54,0,7.1,.38,1.72);
    for(const truck of [-4.48,4.48]){
      box(rubber,truck,.42,0,2.37,.33,1.88);
      for(const x of [truck-.79,truck+.79])for(const z of [-.718,.718]) {
        rod(metal,[x,.31,z-.085],[x,.31,z+.085],.31);
        rod(rubber,[x,.31,z-.102],[x,.31,z+.102],.245);
      }
    }
    for(const z of [-.77,.77])for(let x=-4.25;x<4.5;x+=.87){
      box(seats,x,1.15,z,.56,.16,.81);
      box(seats,x-.25,1.45,z,.12,.57,.81);
    }
    for(const x of [-3.6,0,3.6])rod(chrome,[x,.86,.35],[x,2.69,.35],.019);
    for(const sign of [-1,1]){
      const nose=sign*7.64;
      rod(chrome,[nose*.996,1.08,0],[nose+sign*.045,1.08,0],.138);
      rod(lamp,[nose+sign*.048,1.08,0],[nose+sign*.057,1.08,0],.099);
      for(const z of [-.69,.69])rod(metal,[sign*7.38,.71,z],[sign*7.51,.71,z],.09);
      box(roof,sign*2.06,3.115,0,.58,.12,.51);
    }
    rod(metal,[2.06,3.17,.06],[-2.81,5.79,0],.034);
    rod(rubber,[-2.96,5.80,0],[-2.65,5.80,0],.049);
    rod(metal,[-2.06,3.18,-.11],[3.30,3.28,-.11],.032);
    // Batch the fixed shell with its fittings. The door leaves keep independent pivots.
    for(const child of [...this.children]){
      if(!child.isMesh)continue;
      if(!pieces.has(child.material))pieces.set(child.material,[]);
      pieces.get(child.material).push(child.geometry);
      this.remove(child);
    }
    for(const [mat,geometries] of pieces){
      const merged=mergeGeometries(geometries);
      this.add(new THREE.Mesh(merged,mat));
      for(const g of geometries)g.dispose();
    }
    const shadow=new THREE.Mesh(new THREE.PlaneGeometry(2*halfBreadth+.7,2*halfLength+.9),
      new THREE.MeshBasicMaterial({color:'#161714',transparent:true,depthWrite:false,opacity:.72,
        map:vehicleShadowTexture(2*halfBreadth,2*halfLength,.718,[-5.27,-3.69,3.69,5.27])}));
    shadow.geometry.rotateX(-Math.PI/2).rotateY(Math.PI/2);
    shadow.position.y=.012;shadow.renderOrder=-1;
    this.add(shadow);
    this.doorFraction=0;
  }

  setDoors(fraction) {
     if(this.doorFraction===fraction)return;
     this.doorFraction=fraction;
     for(const {base,hinge,joint} of this.folds){
       base.rotation.y=joint*fraction*1.40;
       hinge.rotation.y=-2*base.rotation.y;
     }
  }
}
