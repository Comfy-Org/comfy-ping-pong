// Shared mesh for the feather palms along the Embarcadero. Crown spread,
// arch and trunk diameter are estimates from ground and aerial plaza photos.
import * as THREE from 'three';
import { pierCoordinates } from './PierOne.js';

// A single cutout follows the bend of every frond. Leaflets overlap along the
// midrib so the crown holds its outline when the texture is mipmapped.
function frondTexture(mature=false) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const rib = 64;
  const leaflets=mature ? 68 : 49;
  const baseWidth=mature ? 4.8 : 14;
  for (let i = 0; i < leaflets; i++) {
    const u = i / leaflets, x = u * 484;
    for (const side of [-1, 1]) {
      const length = (16 + 45*Math.sin(Math.PI*u)**.65) * (.94 + .06*Math.sin(i*4.6+side));
      const rake = (18 + 15*u) * (1-u**6);
      const brightness = Math.round(203 + 40*Math.sin(i*.93+side)**2);
      ctx.fillStyle = 'rgb(' + [brightness,brightness,brightness].join(',') + ')';
      ctx.beginPath();
      ctx.moveTo(x,rib);
      ctx.quadraticCurveTo(x+3,rib+side*length*.48,x+rake,rib+side*length);
      ctx.quadraticCurveTo(x+baseWidth+4,rib+side*length*.39,x+baseWidth,rib);
      ctx.fill();
    }
  }
  ctx.fillStyle = '#ede9bd';
  ctx.beginPath();
  ctx.moveTo(0,rib-2.5);
  ctx.lineTo(512,rib);
  ctx.lineTo(0,rib+2.5);
  ctx.fill();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

// Old leaf scars form irregular horizontal ridges around a mature palm trunk.
function barkTexture() {
  const canvas=document.createElement('canvas');
  canvas.width=256;canvas.height=256;
  const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(256,256);
  let seed=17;
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const angle=x*Math.PI/128,phase=y+2.8*Math.sin(angle*2+y*.049)+1.3*Math.sin(angle*7);
    const ridge=Math.sin(phase*Math.PI/8);
    const tone=169+23*ridge-43*Math.max(ridge,0)**8+27*(seed/4294967296-.5);
    const offset=(y*256+x)*4;
    pixels.data.set([tone,tone,tone+2,255],offset);
  }
  ctx.putImageData(pixels,0,0);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;map.anisotropy=8;
  return map;
}

function palmGeometry(mature=false) {
  const positions = [], colors = [], uvs = [];
  function triangle(a, b, c, color) {
    positions.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) colors.push(color.r, color.g, color.b);
  }
  function quad(a, b, c, d, color) {
    triangle(a, b, c, color);
    triangle(a, c, d, color);
  }
  const bark = new THREE.Color(mature ? '#a29998' : '#766958'), oldLeaf = new THREE.Color('#766849');
  // Mature date palms on the North Point median have a near-cylindrical foot.
  const trunk = mature
    ? [[0,.39],[.25,.38],[.8,.36],[5.7,.31],[7.65,.34],[8.10,.50],[8.60,.60],[8.93,.40]]
    : [[0,.47],[.25,.53],[.8,.39],[5.7,.32],[7.65,.36],[8.10,.53],[8.60,.60],[8.93,.40]];
  const trunkPoint = (side,[y,r]) => {
    const a = side * Math.PI / 6;
    return [r * Math.cos(a), y, r * Math.sin(a)];
  };
  const soil = new THREE.Color('#594d39'), stone = new THREE.Color('#a59d88');
  if(!mature){
    for (let i = 0; i < 12; i++) {
      triangle([0,.016,0],trunkPoint(i+1,[.016,.78]),trunkPoint(i,[.016,.78]),soil);
      quad(trunkPoint(i,[.016,.78]),trunkPoint(i+1,[.016,.78]),
        trunkPoint(i+1,[.022,.87]),trunkPoint(i,[.022,.87]),stone);
    }
  }
  while(uvs.length<positions.length*2/3)uvs.push(0,0);
  for (let row = 1; row < trunk.length; row++) {
    for (let i = 0; i < 12; i++) {
      const tone = bark.clone().multiplyScalar(.87 + .21 * Math.pow(Math.sin(i * 7.1), 2));
      quad(trunkPoint(i,trunk[row-1]),trunkPoint(i,trunk[row]),trunkPoint(i+1,trunk[row]),trunkPoint(i+1,trunk[row-1]),tone);
      const u=i/12,end=(i+1)/12,lo=trunk[row-1][0],hi=trunk[row][0];
      // Trimmed leaf scars tilt and change course around the rim of the trunk.
      const a=mature ? .018*Math.sin(6*Math.PI*u)+.009*Math.sin(10*Math.PI*u) : 0;
      const b=mature ? .018*Math.sin(6*Math.PI*end)+.009*Math.sin(10*Math.PI*end) : 0;
      uvs.push(u,lo+a,u,hi+a,end,hi+b,u,lo+a,end,hi+b,end,lo+b);
    }
  }
  // The retained leaf bases give the neck its rough, pineapple-shaped collar.
  for (let row = 0; row < 6; row++) for (let i = 0; i < 12; i++) {
    const side = i + (row % 2) * .5, y = 7.77 + row * .17, r = .47 + .14 * Math.sin(row * .56);
    quad(trunkPoint(side,[y-.11,r]),trunkPoint(side-.49,[y+.10,r]),
      trunkPoint(side,[y+.22,r+.1]),trunkPoint(side+.49,[y+.10,r]),oldLeaf);
  }

  const barkVertices = positions.length / 3;
  while(uvs.length<barkVertices*2)uvs.push(0,0);
  const foliage = ['#777146','#586234','#627539','#829044','#9ba44e'].map(c => new THREE.Color(c));
  // Drooping old fronds form a skirt. The middle tier spreads sideways while
  // the newer growth rises from the centre. Each blade folds about its midrib.
  const tiers = [
    {count:10, reach:3.20, lift:.90, drop:2.40, tone:0},
    {count:15, reach:4.35, lift:1.45, drop:1.65, tone:1},
    {count:12, reach:3.80, lift:1.35, drop:.32, tone:2},
    {count:8, reach:2.68, lift:.82, drop:-2.16, tone:3}
  ];
  if(mature){
    tiers.unshift({count:18, reach:2.66, lift:.77, drop:2.95, tone:0});
    tiers.push({count:15, reach:2.0, lift:1.25, drop:-3.5, tone:3});
    tiers[2].count=22;
    tiers[3].count=19;
  }
  for (const [layer,tier] of tiers.entries()) {
    for (let i = 0; i < tier.count; i++) {
      const angle = 2*Math.PI*i/tier.count + layer*.77 + .07*Math.sin(i*3.32);
      const dx = Math.cos(angle), dz = Math.sin(angle);
      const reach = tier.reach*(mature ? 1.09 : 1)*(1+.10*Math.sin(i*7.3+layer));
      const point = (t, lateral=0, sag=0) => {
        const curl = .18*t*t*Math.sin(i*5.6+layer) + lateral;
        return [dx*reach*t-dz*curl, 8.50 + layer*.14 + 4*tier.lift*t*(1-t) - tier.drop*t*t - sag,
          dz*reach*t+dx*curl];
      };
      const green = foliage[tier.tone + (i%3===0 ? 1 : 0)];
      const underside = green.clone().multiplyScalar(.77);
      const edge = (t, side) => {
        const width = (.24 + .54*Math.sin(Math.PI*t)**.6) * (1 - .09*layer);
        return point(t, side*width, width*.45);
      };
      for (let j = 0; j < 6; j++) {
        const t = j/6, end = (j+1)/6;
        for (const side of [-1,1]) {
          const v = (1+side)/2;
          quad(point(t),edge(t,side),edge(end,side),point(end),side>0 ? green : underside);
          uvs.push(t,.5,t,v,end,v,t,.5,end,v,end,.5);
        }
      }
    }
  }
  if(mature){
    for(let i=0;i<positions.length;i+=3)positions[i]+=.040*positions[i+1];
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  geometry.addGroup(0,barkVertices,0);
  geometry.addGroup(barkVertices,positions.length/3-barkVertices,1);
  geometry.computeVertexNormals();
  return geometry;
}

export function addWaterfrontPalms(parent, ground, colliders, rows) {
  const variants=new Map();
  const material = new THREE.MeshLambertMaterial({vertexColors:true, side:THREE.DoubleSide, map:barkTexture()});
  const leaves = new THREE.MeshLambertMaterial({
    vertexColors:true, side:THREE.DoubleSide, map:frondTexture(), alphaTest:.32, alphaToCoverage:true
  });
  const transform = new THREE.Object3D();
  for (const [name,sites,heightScale=1,spread=1,base=0,mature=false] of rows) {
    if (!sites.length) continue;
    if(!variants.has(mature)){
      const barkFinish=mature ? material.clone() : material;
      const crownFinish=mature ? leaves.clone() : leaves;
      if(mature){
        const relief=new THREE.TextureLoader().load(new URL('./textures/pier-31-palm-bark.webp',import.meta.url).href);
        relief.colorSpace=THREE.SRGBColorSpace;relief.wrapS=relief.wrapT=THREE.RepeatWrapping;relief.anisotropy=8;
        barkFinish.map=relief;
        barkFinish.emissive.set('#292626');
        crownFinish.map=frondTexture(true);
        crownFinish.emissive.set('#252a14');
      }
      variants.set(mature,{geometry:palmGeometry(mature),materials:[barkFinish,crownFinish]});
    }
    const variant=variants.get(mature);
    const trees = new THREE.InstancedMesh(variant.geometry,variant.materials,sites.length);
    trees.name = name;
    sites.forEach(([x,z],i) => {
      const seed = Math.sin(x*1.31+z*3.15);
      const girth = (1 + .10*seed)*spread;
      transform.position.set(x,ground.heightAt(x,z)+base,z);
      transform.rotation.y = x*.7+z*.4;
      transform.scale.set(girth,(1+.12*Math.sin(x*.34-z*.22))*heightScale,girth);
      transform.updateMatrix();
      trees.setMatrixAt(i,transform.matrix);
      const r = .45*girth;
      colliders.push({minX:x-r,maxX:x+r,minZ:z-r,maxZ:z+r,name:'tree'});
    });
    trees.computeBoundingSphere();
    parent.add(trees);
  }
}

export function palmShadowStamp(color){
  const shade=document.createElement('canvas');
  shade.width=shade.height=256;
  const pen=shade.getContext('2d');
  pen.translate(128,128);pen.fillStyle=color;pen.strokeStyle=pen.fillStyle;
  // One silhouette per crown so overlapping leaflets do not accumulate opacity.
  for(let i=0;i<39;i++){
    const angle=i*2.40,reach=74+39*Math.sin(i*8.1)**2,curve=17*Math.sin(i*2.7);
    pen.save();pen.rotate(angle);
    pen.beginPath();pen.moveTo(0,0);pen.quadraticCurveTo(reach*.5,0,reach,curve);pen.lineWidth=1.2;pen.stroke();
    for(let j=0;j<25;j++){
      const t=j/25,base=t*reach,mid=curve*t*t;
      for(const side of [-1,1]){
        pen.beginPath();pen.moveTo(base,mid);
        pen.lineTo(base+10,mid+side*(2+10*Math.sin(t*Math.PI)));
        pen.lineTo(base+5,mid);pen.fill();
      }
    }
    pen.restore();
  }
  return shade;
}

// Lay the same paving image across the planting strips and the lower track bed.
export function palmMedianPaving(paving,palms,{left,right,near,far}){
  const canvas=document.createElement('canvas');
  canvas.width=2048;canvas.height=512;
  const ctx=canvas.getContext('2d');
  const x=u=>(u-left)*canvas.width/(right-left),y=v=>(far-v)*canvas.height/(far-near);
  const tile=paving.map.image,step=18;
  for(let j=0;j<canvas.height;j+=step)for(let i=0;i<canvas.width;i+=step){
    ctx.drawImage(tile,i,j,step,step);
    ctx.fillStyle='rgba(72,73,75,.24)';
    for(let row=0;row<4;row++){
      const yy=j+row*step/4;
      ctx.fillRect(i,yy,step,.8);
      for(let xx=i+(row%2)*step/4;xx<i+step;xx+=step/2)ctx.fillRect(xx,yy,.8,step/4);
    }
  }
  const shade=palmShadowStamp('#202431');
  for(const world of palms){
    const [u,v]=pierCoordinates(...world),cx=x(u),cy=y(v),crownX=x(u-6.1),crownY=y(v+.5);
    ctx.save();ctx.globalAlpha=.65;ctx.strokeStyle='#282932';ctx.lineWidth=8;
    ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(crownX,crownY);ctx.stroke();
    ctx.drawImage(shade,crownX-97,crownY-83,194,166);ctx.restore();
    ctx.fillStyle='#958a77';ctx.beginPath();ctx.ellipse(cx,cy,23,22,0,0,2*Math.PI);ctx.fill();
  }
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;map.matrixAutoUpdate=false;
  const [u0,v0]=pierCoordinates(0,0),[ux,vx]=pierCoordinates(1,0),[uz,vz]=pierCoordinates(0,-1);
  map.matrix.set((ux-u0)/(right-left),(uz-u0)/(right-left),(u0-left)/(right-left),
    (vx-v0)/(far-near),(vz-v0)/(far-near),(v0-near)/(far-near),0,0,1);
  const material=paving.clone();material.color.set('#e0dfdd');material.map=map;
  return material;
}
