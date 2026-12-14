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
  blocksCamera(x,y,z) {
    if (!contains(this.bounds,x,z)) return false;
    const h=this.height(x,z);
    return y>=h-.29 && y<=h+.05 && this.deck.some(r=>contains(r,x,z));
  }
}
