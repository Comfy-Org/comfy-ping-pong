import '../stream/stream.css'; // (the map's own look: .so-map, and the colours it's drawn in)
import './city.css';
import { Minimap } from '../stream/Minimap.js';

/**
 * The map in the corner, when it's you that's walking.
 *
 * It's the stream's map (stream/Minimap.js), which was only ever on the stream's overlay. A city
 * that wants it while you play puts it up through this: the same map, drawn by the same code from
 * the same lists (the ground Explore keeps you to, the city's shapes from OpenStreetMap, the names of
 * its places), in a layer of its own over the game. It's in the top left corner, out of the way of
 * the hints along the bottom and a thumb's stick on a phone.
 *
 *   explore   the game's Explore, for the ground
 *   stops     the places to name: [{ name, at: [x, z] }] (a city's tour)
 *   north     how far the scene is turned from the compass (rad)
 *   chart     the city under the ground: { land, blocks, parks, streets, credit } (stream/MapData.js's shape)
 *   road      { is(x, z), minX, maxX, minZ, maxZ }: where the ground is roadway
 */
export class CityMap {
  constructor({ explore, stops, north, chart = null, road = null }) {
    this.stops = stops;
    // What the map asks of the overlay it's on: somewhere to be, and the thing it goes in under (here, nothing).
    this.root = document.createElement('div');
    this.root.className = 'stream-overlay city-hud';
    this.root.hidden = true;
    const over = document.createElement('i');
    over.hidden = true;
    this.root.appendChild(over);
    document.body.appendChild(this.root);
    this.map = new Minimap({ root: this.root, black: over }, { explore, stops, road, north });
    if (chart) this.map.chart(chart);
    this._at = { x: 0, z: 0, yaw: 0, index: -1, leg: '', ahead: [], spot: (i) => stops[i].at };
  }

  /** What it's showing, for the checks and anyone looking from the console (Minimap's own `state`). */
  get state() {
    return this.map.state;
  }

  show(on) {
    this.root.hidden = !on;
  }

  /** Each frame: where the walker is and which way it's facing (yaw as Explore has it, 0 along +z). */
  update(x, z, yaw) {
    if (this.root.hidden) return;
    Object.assign(this._at, { x, z, yaw });
    this.map.update(this._at, true);
  }
}
