import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// The soft bag under the first window desk in the office walkthrough.
// Dimensions (about 32 × 22 × 46 cm) are estimated against the monitor carton.
export function officeDaypack() {
  const pieces = [];
  const black = new THREE.Color('#33363a'), piping = new THREE.Color('#535659');
  function part(geometry, color) {
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    const pos = flat.attributes.position, normal = flat.attributes.normal;
    const uv = flat.attributes.uv;
    // Keep the weave at the same scale on the pocket, sides and straps.
    for (let i=0; i<pos.count; i++) {
      const x = Math.abs(normal.getX(i)) > .75 ? pos.getZ(i) : pos.getX(i);
      uv.setXY(i, x*11, pos.getY(i)*11);
    }
    const tones = new Float32Array(flat.attributes.position.count * 3);
    for (let i=0; i<pos.count; i++) {
      const gusset = color === black ? 1 + .85 * Math.abs(normal.getX(i)) : 1;
      tones[i*3] = color.r * gusset;
      tones[i*3+1] = color.g * gusset;
      tones[i*3+2] = color.b * gusset;
    }
    flat.setAttribute('color',new THREE.BufferAttribute(tones,3));
    pieces.push(flat);
  }
  function pocket(width,height,depth,base,front,color) {
    const s = new THREE.Shape();
    s.moveTo(-width*.43,0);
    s.quadraticCurveTo(-width*.54,.025,-width*.48,height*.45);
    s.bezierCurveTo(-width*.45,height*.88,-width*.29,height,width*.03,height);
    s.bezierCurveTo(width*.35,height,width*.47,height*.84,width*.48,height*.43);
    s.quadraticCurveTo(width*.53,.018,width*.40,0);
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s,{
      depth,bevelEnabled:true,bevelThickness:.015,bevelSize:.014,bevelSegments:3,curveSegments:10,
    });
    geo.translate(0,base,front);
    part(geo,color);
  }
  function cord(points,radius,color) {
    const curve = new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    part(new THREE.TubeGeometry(curve,16,radius,6,false),color);
  }
  pocket(.28,.416,.105,.019,-.062,black);
  pocket(.225,.225,.045,.027,.053,new THREE.Color('#424548'));
  for (const sign of [-1,1]) {
    cord([[sign*.075,.352,-.070],[sign*.111,.292,-.133],[sign*.111,.159,-.145],
      [sign*.085,.077,-.079]],.014,black);
  }
  cord([[-.047,.408,-.036],[-.038,.453,-.047],[.038,.455,-.045],[.048,.408,-.034]],.009,black);
  cord([[-.134,.157,.047],[-.130,.289,.047],[-.088,.387,.052],
    [.009,.422,.053],[.092,.382,.052],[.134,.27,.048],[.136,.158,.044]],.004,piping);
  cord([[-.092,.192,.10],[-.046,.235,.107],[.039,.236,.107],[.096,.197,.099]],.004,piping);
  cord([[.094,.198,.105],[.081,.164,.110]],.005,new THREE.Color('#828385'));

  const cloth = document.createElement('canvas');
  cloth.width = cloth.height = 64;
  const weave = cloth.getContext('2d');
  weave.fillStyle = '#e1dfdc'; weave.fillRect(0,0,64,64);
  for (let row=0; row<32; row++) {
    for (let col=0; col<32; col++) {
      weave.fillStyle = (row+col)%2 ? '#fbfaf8' : '#d0d0ce';
      weave.fillRect(2*col,2*row,1,2);
    }
  }
  const textile = new THREE.CanvasTexture(cloth);
  textile.colorSpace = THREE.SRGBColorSpace;
  textile.wrapS = textile.wrapT = THREE.RepeatWrapping;
  const mesh = new THREE.Mesh(mergeGeometries(pieces),new THREE.MeshStandardMaterial({
    map:textile,vertexColors:true,roughness:.94,
  }));
  // Rest the bag back against the steel foot, with its bottom on the carpet.
  mesh.geometry.rotateX(-.10);
  mesh.geometry.computeBoundingBox();
  mesh.geometry.translate(0,-mesh.geometry.boundingBox.min.y,0);
  mesh.name = 'Daypack under first window desk';
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
