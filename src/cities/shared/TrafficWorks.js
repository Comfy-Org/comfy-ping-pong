import { crossingClear } from './transit/BusRoute.js';
import { inside } from './Clip.js';

// A permit is a point on the curb. Restrict only a nearby, aligned lane.
// Leave crossings, sidewalks and sites on other routes to the usual props.
export function coordinateWorks(routes, sites, { boundary, crossings }) {
  for (const { flow } of routes) {
    if (flow) flow.profile.closures = flow.profile.closures.filter(c => !c.work);
  }
  const visible = [];
  for (const site of sites) {
    if (site.kind !== 'lane' && !(site.closed && ['work','incident'].includes(site.kind))) {
      visible.push(site);
      continue;
    }
    let best;
    for (const { lane, flow } of routes) {
      if (!flow) continue;
      const s = lane.project(site,7);
      if (s == null) continue;
      const p = lane.at(s,{}), a = lane.at(s-1,{}), b = lane.at(s+1,{});
      const heading = Math.atan2(b.x-a.x,b.z-a.z);
      if (Math.cos(heading-site.heading) < .86) continue;
      const d = Math.hypot(p.x-site.x,p.z-site.z);
      if (!best || d < best.d) best = { d,s,lane,heading,closures:flow.profile.closures };
    }
    if (!best) { visible.push(site); continue; }
    const { s,lane,heading,closures } = best;
    if (closures.some(c => s >= (c.gate ?? c.start)-8 && s <= c.end+8)) continue;
    const dx = Math.sin(heading), dz = Math.cos(heading);
    let gate;
    for (let at=s; at>=Math.max(2,s-14); at--) {
      const p = lane.at(at,{});
      if (at > lane.length-2 || !crossingClear(p,dx,dz,{ crossings,length:1,width:2.8 })) continue;
      if ([-1.5,1.5].some(w => !inside(boundary,[p.x+w*dz,p.z-w*dx]))) continue;
      gate = { ...p,heading,kind:'gate' };
      closures.push({ start:at, end:s+1, gate:at, work:true });
      break;
    }
    visible.push(gate ?? site);
  }
  return visible;
}
