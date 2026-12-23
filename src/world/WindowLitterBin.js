import * as THREE from 'three';

// The dark barrel, folded grey liner and rolled stainless mouth are visible
// between the display window and the snake plants in the lobby photograph.
export function windowLitterBin(steel, body) {
  const group = new THREE.Group();
  const plastic = new THREE.MeshStandardMaterial({ color:'#676962', roughness:.48, side:THREE.DoubleSide });
  const turn = (material,profile) => {
    const geometry=new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),48);
    const part=new THREE.Mesh(geometry,material);
    part.castShadow=part.receiveShadow=true;
    group.add(part);
  };
  turn(body,[[.162,.004],[.174,.014],[.177,.044],[.18,.54],[.173,.56]]);
  turn(steel,[[.18,.530],[.188,.534],[.191,.541],[.191,.604],[.189,.613],
    [.183,.619],[.165,.617],[.157,.609],[.155,.592],[.155,.557]]);
  turn(plastic,[[.155,.559],[.132,.518],[.115,.37],[.087,.31],[0,.307]]);

  const vertices=[],uv=[],indices=[],segments=72;
  const rings=[[.181,.435],[.185,.444],[.181,.452],[.182,.475],[.184,.503],[.179,.538]];
  for(const [j,[radius,y]] of rings.entries()) {
    for(let i=0;i<=segments;i++) {
      const a=2*Math.PI*i/segments;
      const pleat=.5+.5*Math.cos(11*a+j*.72+.64*Math.sin(5*a));
      const r=radius+.0045*pleat;
      const skirt=(.012*Math.sin(3*a)+.008*Math.cos(7*a))*(1-j/(rings.length-1));
      vertices.push(r*Math.sin(a),y+skirt,r*Math.cos(a));
      uv.push(i/segments,j/(rings.length-1));
      if(j>0 && i>0) {
        const k=j*(segments+1)+i;
        indices.push(k-segments-2,k-segments-1,k,k-segments-2,k,k-1);
      }
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  // Shallow diagonal folds catch the light at the doubled-over lower edge.
  const cloth=document.createElement('canvas');
  cloth.width=512;cloth.height=96;
  const ctx=cloth.getContext('2d');
  ctx.fillStyle='#71716c';ctx.fillRect(0,0,512,96);
  for(let i=0;i<14;i++) {
    const start=i*37+5*Math.cos(3*i),end=start+26+16*Math.sin(i);
    for(const offset of [-512,0,512]) {
      ctx.beginPath();ctx.moveTo(offset+start,0);
      ctx.bezierCurveTo(offset+start+4,35,offset+end-13,65,offset+end,85);
      ctx.strokeStyle='rgba(44,45,43,.58)';ctx.lineWidth=2.1;ctx.stroke();
      ctx.translate(1.3,0);
      ctx.strokeStyle='rgba(216,217,211,.52)';ctx.lineWidth=1.1;ctx.stroke();
      ctx.translate(-1.3,0);
    }
  }
  const hem=ctx.createLinearGradient(0,74,0,96);
  hem.addColorStop(0,'rgba(236,235,225,0)');
  hem.addColorStop(.76,'rgba(227,227,220,.34)');
  hem.addColorStop(1,'rgba(78,79,76,.32)');
  ctx.fillStyle=hem;ctx.fillRect(0,74,512,22);
  const folds=new THREE.CanvasTexture(cloth);
  folds.colorSpace=THREE.SRGBColorSpace;folds.wrapS=THREE.RepeatWrapping;
  const sleeve=new THREE.MeshStandardMaterial({map:folds,roughness:.38,side:THREE.DoubleSide});
  group.add(new THREE.Mesh(geometry,sleeve));
  return group;
}
