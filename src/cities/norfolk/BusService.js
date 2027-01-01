import timetable from './bus-schedule.json?city-timetable' with { type: 'json' };
import { unpackTimetable } from '../shared/Timetable.js';
import { serviceDays } from './BusClock.js';
import { busRoute, projectBus } from './BusRoute.js';
import { busService as service } from '../shared/transit/BusService.js';

export function busService(initial = timetable) {
  return service({ serviceDays, busRoute, projectBus, holdLastFix: true }, unpackTimetable(initial));
}
