import { Group } from 'three';
import { appendWalkableRows, boxOf } from './Polygon.js';
import { StreetLevel } from '../StreetLevel.js';

export function streetFloors(Ground) {
  return (game, explore) => {
    explore.lobby = new Ground(game, explore);
    explore.elevator = new StreetLevel(explore, explore.lobby);
  };
}

export class StreetGround {
  constructor(game, explore, id, rects, WALK) {
    this.game = game;
    this.explore = explore;
    this.group = new Group();
    this.group.name = id;
    this.group.visible = false;
    /** What a walker's pushed out of: every building's footprint, a row at a time (plan.js: strips). */
    this.colliders = [];
    this.spots = [];
    this.rects = rects;
    this.camRects = [{ minX: WALK.minX - 30, maxX: WALK.maxX + 30, minZ: WALK.minZ - 30, maxZ: WALK.maxZ + 30, top: 160 }];
    /** The walls near you, for the camera: a few dozen of `colliders`, chosen again as you move (_nearby). */
    this.camBlocks = [];
    this.active = false;
    this._built = null;
    this._focus = null;
    game.scene.add(this.group);
  }

  /** Builds it the first time; resolves when it's ready. */
  ready() {
    return (this._built ??= this._build().catch((e) => {
      console.error(this.group.name, e);
      this._built = null;
    }));
  }

  zoneAt(x, z) {
    return this.laid.zone(x, z);
  }

  groundAt() {
    return 0;
  }

  surfaceAt() {
    return 'concrete';
  }

  /** Is this roadway? (The stream's walker keeps to the sidewalk where it can, and its map draws the streets from this.) */
  roadAt(x, z) {
    return this.laid.road(x, z);
  }

  leave() {
    this._session.leave();
    this._session = null;
  }

  update(dt) {
    this._session?.update(dt);
  }
}

export function surveyFloors(id, boundary, load) {
  // The menu can prefetch this module. Wait for ready() to fetch the survey,
  // street builders and fleet, just as for the other street-level cities.
  class Ground extends StreetGround {
    constructor(game, explore) {
      const rects = [], bounds = boxOf(boundary);
      appendWalkableRows(rects, boundary, bounds.minZ + 1, bounds.maxZ - 1, .6, 2);
      super(game, explore, id, rects, bounds);
    }

    async _build() {
      const { build } = await load();
      this._enter = await build(this);
    }

    enter() {
      this._session = this._enter();
    }
  }

  return streetFloors(Ground);
}
