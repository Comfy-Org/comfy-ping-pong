import { Group } from 'three';
import { readSnapshot } from './Environment.js';
import { ferryRuns } from './RiverService.js';
import { coordinateWorks } from './TrafficWorks.js';
import { visibleWork } from './StreetEvents.js';
import { paddleFerry, workSites } from './RiverProps.js';

export function riverScene(street, { path, serviceDays, grade, finishes, limit, read = readSnapshot }) {
  const data = {}, pending = {}, boats = [], works = new Group();
  works.name = 'Temporary works';
  street.group.add(works);
  const { traffic } = street;
  const speeds = new WeakMap();
  const profiles = [];
  let sites = [], previous = '[]', runs = [], sampled = -Infinity, next = 0, checked = 0;
  function poll() {
    next = Date.now()+60000;
    return Promise.all(['ferry','roadwork','permits'].map(name => pending[name] ??= read(name).then(value => {
      data[name] = value;
    }).catch(() => {
      if (name !== 'ferry') delete data[name];
    }).finally(() => { delete pending[name]; sampled = -Infinity; })));
  }
  let dirty = true;
  function sample(now) {
    sampled = Math.floor(now/1000)*1000;
    const schedule = data.ferry?.status === 'scheduled' && !data.ferry.stale && data.ferry.schedule;
    try { runs = schedule ? ferryRuns(schedule,serviceDays(sampled/1000)) : []; }
    catch { runs = []; }
    sites = visibleWork(data.roadwork,data.permits,now,limit);
    dirty = true;
  }
  function rebuild() {
    const routes = traffic.routes ?? [];
    if (!dirty && !routes.some((r,i) => r.flow?.profile !== profiles[i])) return;
    dirty = false;
    routes.forEach((r,i) => { profiles[i] = r.flow?.profile; });
    const props = traffic.flow?.works ? coordinateWorks(routes,sites,traffic.flow.works) : sites;
    const key = JSON.stringify(props);
    if (key === previous) return;
    previous = key;
    for (const mesh of works.children) { mesh.geometry.dispose(); mesh.dispose(); }
    works.clear();
    workSites(works,props,grade,finishes.paint);
    checked = 0;
  }
  function slowTraffic() {
    // Change only cruise targets. The existing acceleration, braking,
    // signals and queue spacing still apply, including on recovery.
    for (const car of traffic.vehicles) {
      // The pool can add or retire a car between municipal updates.
      if (!speeds.has(car)) speeds.set(car,car.max);
      const max = speeds.get(car);
      const { x,z } = car.obj.position;
      let speed = max;
      for (const site of sites) {
        if (site.kind === 'sidewalk' || site.kind === 'scaffold') continue;
        const d = Math.hypot(site.x-x,site.z-z);
        speed = Math.min(speed, 3 + Math.max(0,d-10)*.23);
      }
      car.max = speed;
    }
  }
  function update(state) {
    const now = Date.now();
    if (now >= next) void poll();
    if (now < sampled || now >= sampled+1000) sample(now);
    rebuild();
    if (now >= checked) { slowTraffic(); checked = now+250; }
    let count = 0;
    for (const run of runs) {
      const distance = run.station + (run.inbound ? -1 : 1)*run.speed*(now-sampled)/1000;
      const pose = path.pose(distance,run.inbound);
      if (!pose || count >= 2) continue;
      const boat = boats[count++] ??= paddleFerry(street.group,finishes);
      const fade = Math.min(1, (path.length - distance) / 18);
      boat.move(pose, run.inbound ? -distance : distance, run.speed, grade + state.offset, state.night, fade);
    }
    for (;count<boats.length;count++) boats[count].root.visible = false;
  }
  return { poll,update };
}
