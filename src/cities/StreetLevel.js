/**
 * For a city that's a street with nothing over it (no office, no roof): what the game asks of the
 * elevator, answered without one.
 *
 * In San Francisco the elevator is what swaps the office, the roof and the street for one another,
 * so it's also what a start on the street goes through (world/Explore.js: startOnStreet →
 * world/Elevator.js: startOn). Here there's one world and nowhere to ride to: starting on the
 * street is putting the street up, and that's all this does. There's no car, no doors, and nothing
 * to call.
 */
export class StreetLevel {
  constructor(explore, street) {
    this.explore = explore;
    this.street = street;
    this.world = 'office';
    this._busy = false;
  }

  /** Start out on the street, as Elevator.startOn has it: resolves true once it's the world that's showing. */
  async startOn(to) {
    if (this._busy || to !== 'lobby' || this.world === 'lobby') return false;
    this._busy = true;
    try {
      await this.street.ready?.();
      if (!this.street._built) return false;
      this.street.enter();
      this.world = 'lobby';
      return true;
    } finally {
      this._busy = false;
    }
  }

  /** (Called back to the match: there's no table here to be called back to.) */
  goHome() {
    if (this.world === 'lobby') this.street.leave();
    this.world = 'office';
  }

  /** There's no call button anywhere. */
  spot() {
    return null;
  }

  tick() {}
}
