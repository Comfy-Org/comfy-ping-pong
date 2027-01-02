import { makeCar } from './Cars.js';
import { Lane } from './Lane.js';
import { Ride } from './Ride.js';

/** A turn of this much (radians) in the next stretch of lane is one to signal for; less is a bend in the road. */
const SIGNAL_FOR = 0.6, SIGNAL_OVER = 14, FLASH = 0.72;

// Each route owns its own queue. Distances are measured along the lane,
// including across the seam. No moving vehicle is a static walk collider.
//
// A route may say which side its street keeps to (`kerb: 'right'`): its vehicles are then made
// with their driver on the left and their doors to the right. `indicators: false` leaves the
// turn signals dark. Whatever else a fleet entry says (`kind`, `color`, `driver`) is the vehicle's
// own business: it goes to `makeVehicle` as it is.
//
// A vehicle that can lean (`lean` and `ride`, as makeCar's have) rides on its springs: its nose
// dips as it brakes, it sits back as it pulls away and it leans out of a bend (Ride.js).
// `suspension: false` keeps every body level.
export class Traffic {
  constructor(parent, routes, { enabled = true, makeVehicle = makeCar, indicators = true, suspension = true, flow } = {}) {
    this.vehicles = [];
    this.front = {};
    this.rear = {};
    this.indicators = indicators;
    this.flow = flow;
    let serial = 0;
    this.routes = routes.map(config => {
      const lane = new Lane(config);
      const build = ({ at, max = 9, ...model }) => {
        const vehicle = makeVehicle(serial++, config.kerb ? { kerb: config.kerb, ...model } : model);
        const car = { ...vehicle, s: lane.wrap(at), speed: Math.min(6, max), max, honkDelay: 0, signal: 0, flash: 0, along: 0 };
        car.springs = suspension && vehicle.lean && vehicle.ride ? new Ride(vehicle.ride) : null;
        parent.add(car.obj);
        this.pose(lane, car, 0);
        return car;
      };
      const queue = config.fleet.map(build);
      this.vehicles.push(...queue);
      const route = { lane, queue, crossings: [] };
      if (flow && queue.length) flow.register(route, i => build(config.fleet[i % config.fleet.length]));
      return route;
    });
    this.setEnabled(enabled);
  }

  setEnabled(enabled) {
    this.enabled = !!enabled;
    this.flow?.enable(this.enabled);
    for (const car of this.vehicles) car.obj.visible = this.enabled;
  }

  // A chord through the wheelbase smooths headings at the joins without
  // cutting the lane's corners. Roll uses actual travel, even when braking.
  // Gives back how far the front wheels are turned, towards the vehicle's +x on the road.
  pose(lane, car, travel) {
    const half = car.wheelbase / 2;
    const rear = lane.at(car.s - half, this.rear);
    const front = lane.at(car.s + half, this.front);
    lane.at(car.s, car.obj.position);
    car.obj.rotation.y = Math.atan2(front.x - rear.x, front.z - rear.z);
    // Compare adjacent wheelbase chords. Steer the front axle about the
    // upright before rolling the tyre, including across the heading seam.
    const ahead = lane.at(car.s + 3 * half, this.rear);
    const turn = Math.atan2(ahead.x - front.x, ahead.z - front.z) - car.obj.rotation.y;
    const steer = !lane.closed && car.s + half >= lane.length ? 0
      : Math.max(-.52, Math.min(.52, Math.atan2(Math.sin(turn), Math.cos(turn))));
    // (A vehicle made for the other side of the road is a mirror image, and its wheels turn the other way in it.)
    const lock = car.obj.scale.x < 0 ? -steer : steer;
    for (const wheel of car.wheels) {
      if (wheel.position.z > 0) {
        wheel.rotation.order = 'YXZ';
        wheel.rotation.y = lock;
      }
      wheel.rotation.x += travel / wheel.userData.radius;
    }
    return steer;
  }

  // The body on its springs: what it is doing along the road and across it, from how its speed
  // has just changed and how tight a circle its front wheels have it on.
  sway(car, dt, steer, weight = 1) {
    const across = car.speed ** 2 * Math.tan(steer) / car.wheelbase;
    car.springs.step(dt, car.along, across);
    car.lean(car.springs.pitch * weight, car.springs.roll * weight);
  }

  update(dt, { pedestrians = [], signals = {}, listener, onPass, onHonk } = {}) {
    if (!this.enabled || !(dt > 0)) return;
    // Don't fast-forward through an intersection after a suspended tab.
    dt = Math.min(dt, .25);
    this.flow?.update(dt, this, pedestrians);
    for (const { lane, queue, crossings, flow } of this.routes) {
      crossings.length = 0;
      for (const p of pedestrians) {
        if (!p || Math.abs(p.y - lane.heightAt(p.x, p.z)) > 2) continue;
        const s = lane.project(p, 2);
        if (s != null) crossings.push(s);
      }
      // Decide from one snapshot, so queue behaviour is independent of draw order.
      for (const car of queue) {
        let free = flow ? flow.clearance(car) : Infinity, person = Infinity;
        for (const other of queue) {
          if (other === car) continue;
          const gap = lane.wrap(other.s - car.s) - (car.len + other.len) / 2;
          free = Math.min(free, gap - 2.5);
        }
        for (const s of crossings) {
          const ahead = lane.wrap(s - car.s);
          if (ahead < lane.length - car.len / 2) person = Math.min(person, ahead - car.len / 2);
        }
        free = Math.min(free, person - 1.5);
        for (const stop of lane.stops) {
          const light = signals[stop.signal];
          const distance = lane.wrap(stop.s - car.s) - car.len / 2;
          // On amber, commit to clearing only if comfortable braking
          // would put the bumper beyond the line. Keep a stopped queue held.
          if (light !== 'y' && car.clearing === stop) car.clearing = null;
          if (light === 'y' && distance >= 0 && distance < car.speed ** 2 / 8 && car.speed > .5) car.clearing = stop;
          if (distance >= 0 && (light === 'r' || (light === 'y' && car.clearing !== stop))) {
            free = Math.min(free, distance - .3);
          }
        }
        // Limit lateral acceleration before a turn. Look ahead on the
        // actual lane, so a bus slows before its nose enters the curve.
        const a = lane.at(car.s + 5, this.front);
        const b = lane.at(car.s + 10, this.rear);
        const bend = !lane.closed && car.s + 10 > lane.length ? 0 : Math.hypot(b.x - a.x * 2 + car.obj.position.x, b.z - a.z * 2 + car.obj.position.z);
        const limit = Math.sqrt(2.4 * 25 / Math.max(.01, bend));
        const room = Math.max(0, free);
        const target = Math.min(flow ? car.max * car.pace : car.max, limit, Math.sqrt(6 * room), room * 1.6);
        const previousSpeed = car.speed;
        car.speed += Math.max(-5 * dt, Math.min(2 * dt, target - car.speed));
        car.travel = Math.min(room, car.speed * dt);
        car.speed = car.travel / dt;
        car.along = (car.speed - previousSpeed) / dt;
        car.setBraking(previousSpeed - car.speed > .4 * dt || car.speed < .45);
        if (this.indicators && car.setIndicator) this.signal(lane, car, dt);
        car.honkDelay -= dt;
        const p = car.obj.position;
        const range = listener ? Math.hypot(p.x - listener.x, p.z - listener.z) : Infinity;
        if (person < 6 && car.speed < 1 && car.honkDelay <= 0 && range < 25) {
          car.honkDelay = 4;
          onHonk?.();
        }
        const close = range < 4.5 && car.speed > 4;
        if (close && !car.passing) onPass?.(car.speed);
        car.passing = close;
      }
      for (const car of queue) {
        car.s = lane.wrap(car.s + car.travel);
        const steer = this.pose(lane, car, car.travel);
        if (car.springs) this.sway(car, dt, steer);
      }
    }
  }

  // Flash the turn signal ahead of a corner, and until the vehicle has straightened up out of it.
  signal(lane, car, dt) {
    let turning = 0;
    if (lane.closed || car.s + SIGNAL_OVER + 4 < lane.length) {
      const a = lane.at(car.s - 2, this.front), ax = a.x, az = a.z;
      const b = lane.at(car.s + 2, this.front), bx = b.x, bz = b.z;
      const c = lane.at(car.s + SIGNAL_OVER, this.front), cx = c.x, cz = c.z;
      const d = lane.at(car.s + SIGNAL_OVER + 4, this.front);
      const swing = Math.atan2(d.x - cx, d.z - cz) - Math.atan2(bx - ax, bz - az);
      const angle = Math.atan2(Math.sin(swing), Math.cos(swing));
      if (Math.abs(angle) > SIGNAL_FOR) turning = Math.sign(angle);
      else if (Math.abs(angle) > SIGNAL_FOR / 3 && Math.sign(angle) === car.signal) turning = car.signal;
    }
    this.blink(car, turning, dt);
  }

  blink(car, turning, dt) {
    if (turning !== car.signal) {
      car.signal = turning;
      car.flash = 0;
    }
    if (!turning) return car.setIndicator(0);
    car.flash = (car.flash + dt) % FLASH;
    car.setIndicator(turning, car.flash < FLASH / 2);
  }

  dispose() {
    this.flow?.dispose();
    for (const car of this.vehicles) car.obj.removeFromParent();
    this.vehicles.length = this.routes.length = 0;
  }
}
