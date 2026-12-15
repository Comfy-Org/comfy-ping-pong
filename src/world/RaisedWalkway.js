import {allowFootprint} from './WalkableFootprint.js';

function rectangles(rings, clearance) {
  const result = [];
  for (const ring of rings) {
    allowFootprint(ring, (minX,maxX,minZ,maxZ) => result.push({minX,maxX,minZ,maxZ}), clearance,.16);
  }
  return result;
}
function contains(rect,x,z) {
  return x>=rect.minX && x<=rect.maxX && z>=rect.minZ && z<=rect.maxZ;
}

// A stair landing selects the upper walking surface for each person separately.
// The lower floor keeps its own obstacles and can continue beneath the deck.
export class RaisedWalkway {
  constructor({floor, connections, enter, leave, height, zone}) {
    this.rects = rectangles([...floor,...connections],.13);
    this.deck = rectangles(floor,0);
    this.enter = rectangles(enter,0);
    this.leave = rectangles(leave,0);
    this.height = height;
    this.zone = zone;
    this.walkers = new WeakSet();
    this.colliders = [];
    this.rooms = [];
    this.bounds = {
      minX:Math.min(...this.rects.map(r=>r.minX))-1, maxX:Math.max(...this.rects.map(r=>r.maxX))+1,
      minZ:Math.min(...this.rects.map(r=>r.minZ))-1, maxZ:Math.max(...this.rects.map(r=>r.maxZ))+1,
    };
  }
  at(character,x,z) {
    if (!contains(this.bounds,x,z) || this.leave.some(r=>contains(r,x,z))) {
      this.walkers.delete(character);
      return null;
    }
    if (this.enter.some(r=>contains(r,x,z))) this.walkers.add(character);
    return this.walkers.has(character) ? this : null;
  }
  heightFor(character,x,z) {
    if (this.walkers.has(character) && contains(this.bounds,x,z)) return this.height(x,z);
  }
  // Bound third-person cameras to the same walls as the room on the deck.
  // An open doorway admits the camera through its span up to the lintel.
  encloseRoom(ring, doorEdge, lintel, ceiling) {
    const walls=ring.map(([x,z],i)=>{
      const [endX,endZ]=ring[(i+1)%ring.length],dx=endX-x,dz=endZ-z;
      return {x,z,dx,dz,lengthSq:dx*dx+dz*dz,door:i===doorEdge};
    });
    const bounds={minX:Math.min(...ring.map(p=>p[0]))-.13,maxX:Math.max(...ring.map(p=>p[0]))+.13,
      minZ:Math.min(...ring.map(p=>p[1]))-.13,maxZ:Math.max(...ring.map(p=>p[1]))+.13};
    this.rooms.push({walls,bounds,lintel,ceiling});
  }
  blocksCamera(x,y,z) {
    if (!contains(this.bounds,x,z)) return false;
    const h=this.height(x,z);
    for(const room of this.rooms){
      if(y<h+.05 || !contains(room.bounds,x,z))continue;
      let inside=false;
      for(const w of room.walls){
        const dx=x-w.x,dz=z-w.z;
        if((w.z>z)!==(w.z+w.dz>z) && dx<w.dx*dz/w.dz)inside=!inside;
        if(w.door && y<room.lintel)continue;
        const t=Math.min(1,Math.max(0,(dx*w.dx+dz*w.dz)/w.lengthSq));
        if((dx-t*w.dx)**2+(dz-t*w.dz)**2<.12**2 && y<room.ceiling(x,z)+.05)return true;
      }
      if(inside && Math.abs(y-room.ceiling(x,z))<.13)return true;
    }
    return y>=h-.29 && y<=h+.05 && this.deck.some(r=>contains(r,x,z));
  }
}
