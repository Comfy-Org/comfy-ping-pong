import * as THREE from 'three';

// National Register 96000679, section 7, pp. 1–2. The warehouse is
// about 20 feet lower than the main roof. Align the two stringcourses
// and keep the existing height of the low wing. Intermediate sill levels
// and the hidden roof decks are estimates from the Spear elevation.
export const warehouseId = 192305907;
export const folgerId = 192305909;
export const sharedBelt = 5.13, upperBelt = 9.75;

export function folgerHeights(street) {
  const wing = street?.buildings.find(b => b.id === warehouseId);
  if (!wing) return street;
  return { ...street, buildings: street.buildings.map(b =>
    b.id === folgerId ? { ...b, h: wing.h + 6.10 } : b) };
}

// Return the parapet around the mapped perimeter. Keep the projecting
// street cornice separate from the cap on the inner face of the wall.
export function folgerRoof(lobby, ring, height, drop) {
  const coping = new THREE.MeshStandardMaterial({color:'#927260',roughness:.83});
  const back = new THREE.MeshStandardMaterial({color:'#754939',roughness:.95});
  // The two rings are wound in opposite directions.
  const area=ring.slice(1).reduce((sum,[x,z],i)=>sum+ring[i][0]*z-ring[i][1]*x,0);
  const inset=Math.sign(area)*.15;
  for (let i=1; i<ring.length; i++) {
    const [x,z]=ring[i-1], [u,v]=ring[i];
    const length=Math.hypot(u-x,v-z);
    if (length<.01) continue;
    const root = new THREE.Group();
    root.position.set(x,height-drop,z);
    root.rotation.y=Math.atan2(z-v,u-x);
    lobby.group.add(root);
    lobby._box(length+.015,drop-.095,.31,back,length/2,0,inset,{parent:root});
    lobby._box(length+.065,.095,.395,coping,length/2,drop-.095,inset,{parent:root});
  }
}

// Use the actual cutout as the glass outline. The baked shadows behind
// the panes still show through. The narrow frames cast real side returns.
export function folgerSash(root,trim,opening,glass,iron,mid,radius,bottom,spring,top,warehouse) {
  const shape = new THREE.Shape(opening.getPoints(16));
  const pane = new THREE.Mesh(new THREE.ShapeGeometry(shape),glass);
  pane.position.z=.041;
  root.add(pane);
  const split = Math.min(top-.62,spring-.03);
  trim(mid,split,.078,2*radius,.076,.072,iron);
  trim(mid,bottom,.079,.058,top-bottom,.072,iron);
  for (const side of [-1,1]) {
    trim(mid+side*(radius-.032),bottom,.075,.064,spring-bottom,.084,iron);
    if (!warehouse) trim(mid+side*radius*.58,bottom,.065,.04,split-bottom,.054,iron);
  }
}

// Brickwork facing the court is a solid fire wall. Wrap the front
// material along the surveyed jogs without copying the windows onto it.
export function warehouseReturn(lobby, ring, height, masonry, width, terra, granite) {
  const sheet = masonry.map.image;
  const tile = document.createElement('canvas');
  tile.width = Math.round(3.40*sheet.width/width);
  tile.height = sheet.height;
  tile.getContext('2d').drawImage(sheet,Math.round(.55*sheet.width/width),0,
    tile.width,tile.height,0,0,tile.width,tile.height);
  const map = new THREE.CanvasTexture(tile);
  map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=THREE.RepeatWrapping;
  map.anisotropy=8;
  const brick=masonry.clone();
  brick.map=brick.emissiveMap=map;
  brick.emissiveIntensity=.29;
  let run=0;
  // Follow the outside of the service bay back to the Spear corner.
  for(let i=5;i<ring.length-1;i++){
    const [x,z]=ring[i], [u,v]=ring[i+1], length=Math.hypot(u-x,v-z);
    const root=new THREE.Group();
    root.position.set(x,0,z);
    root.rotation.y=Math.atan2(z-v,u-x);
    lobby.group.add(root);
    const course=(a,b,y,h,depth,material)=>{
      const box=lobby._box(b-a,h,depth,material,(a+b)/2,y,depth/2-.012,{parent:root});
      if(material!==brick)return;
      const {position,uv}=box.geometry.attributes;
      for(let k=0;k<uv.count;k++){
        uv.setXY(k,(run+position.getX(k)+(a+b)/2)/3.4,(position.getY(k)+box.position.y)/height);
      }
    };
    const start=0;
    const end=i===ring.length-2?length+.37:length;
    course(start,end,0,height-.095,.052,brick);
    course(start,end,.01,.79,.112,granite);
    course(start,end,.8,.20,.156,granite);
    for(const y of [sharedBelt,upperBelt])course(start,end,y-.23,.15,.143,terra);
    // Project the two end panels around a recessed centre. The roof
    // band crosses the pilasters and continues around the inside corner.
    if(length>4){
      for(const left of [start,end-.92]){
        course(left,left+.92,1,height-2.34,.138,brick);
        for(let y=1.16;y<height-1.62;y+=.516)
          course(left,left+.92,y+.083,.072,.173,brick);
      }
    }
    course(start,end,height-1.36,.19,.158,brick);
    course(start,end,height-.61,.145,.223,terra);
    course(start,end,height-.144,.14,.266,terra);
    run+=length;
  }
}

// The projecting masonry panels frame a narrow recessed stack of
// windows. Register the courses on all four returns with the front atlas.
export function warehousePanels(trim,masonry,terra,width,height) {
  const pier=(l,r,base,top,depth)=>{
    const box=trim((l+r)/2,base,depth-.108,r-l,top-base,.216,masonry);
    const {position,uv}=box.geometry.attributes;
    for(let i=0;i<uv.count;i++)
      uv.setXY(i,(position.getX(i)+box.position.x)/width,(position.getY(i)+box.position.y)/height);
  };
  const bay=width/3;
  for(const x of [0,width-bay]){
    pier(x,x+bay,sharedBelt-.12,height-1.28,.367);
    for(const start of [x,x+bay-.59]){
      pier(start,start+.59,sharedBelt,height-1.31,.425);
      for(let y=sharedBelt+.27;y<height-1.55;y+=.516)
        pier(start,start+.59,y,y+.075,.456);
    }
  }
  pier(0,width,height-1.38,height-1.20,.465);
  for(let x=.12;x<width-.14;x+=.34) pier(x,x+.185,height-1.26,height-1.06,.51);
  pier(0,width,height-1.08,height-.95,.55);
  pier(0,width,height-.95,height-.62,.348);
  trim(width/2,height-.62,.24,width,.14,.68,terra);
  pier(0,width,height-.48,height-.14,.388);
  trim(width/2,height-.14,.32,width+.095,.14,.75,terra);
}
