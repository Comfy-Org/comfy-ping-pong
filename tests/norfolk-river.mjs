// All overrides are confined to an isolated Playwright page.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { launch, URL } from './env.mjs';
import { streetFeeds } from '../scripts/norfolk-streets.mjs';
import { riverPath } from '../src/cities/norfolk/RiverRoute.js';

const out = 'var/norfolk-environment/';
await mkdir(out,{ recursive:true });
const day = Date.parse('2027-01-01T17:00:25Z'), night = Date.parse('2027-01-02T02:00:25Z');
const schedule = { start:20270101, end:20270102, services:[{ exceptions:{ 20270101:true } }],
  legs:[12,21].map(h => ({ service:0,depart:h*3600,arrive:h*3600+900,distance:990,inbound:false })) };
function at(time) {
  function site(kind,p) {
    const point = streetFeeds.snap(p,kind,'','right');
    assert.ok(point);
    return { ...point,kind,closed:true,start:time-10000,end:time+60000 };
  }
  const layer = records => ({ status:'live',fetchedAt:time,records });
  return {
    ferry:{ status:'scheduled',schedule },
    roadwork:{ status:'live',layers:{ work:layer([site('work',[106.8,-95.2])]) } },
    permits:layer([site('scaffold',[-177,233]),site('sidewalk',[-177,222])]),
  };
}
const browser = await launch();
try {
  const page = await browser.newPage({ viewport:{ width:1440,height:900 } });
  const errors = [];
  page.on('pageerror',e => errors.push(e.message));
  let data = at(day);
  await page.clock.setFixedTime(new Date(day));
  await page.route(/__(ferry|roadwork|permits|weather|water|planes)\.json$/, route => {
    const id = /__(\w+)\.json$/.exec(route.request().url())[1];
    return route.fulfill({ json:data[id] ?? { status:'offline' } });
  });
  await page.goto(URL+'?city=norfolk&npcs=0');
  await page.click('[data-a=ai]');
  await page.waitForFunction(() => window.game && !game.curtain && game.explore?.active &&
    !game.explore.cinematic && game.explore.lobby?.river, null, { timeout:120000 });
  async function shot(name, time, from, to, fov = 47) {
    await page.clock.setFixedTime(new Date(time));
    const check = await page.evaluate(async ({ from,to,fov,name }) => {
      const s = game.explore.lobby, traffic = s.traffic;
      const { lane,queue } = traffic.routes[0], car = queue[0];
      if (name === 'roadwork') {
        car.s = lane.project({ x:106.8,z:-95.2 },4) - 6;
        traffic.pose(lane,car,0);
        car.speed = 8;
      }
      await s.river.poll();
      s.environment.update(3600);
      s.river.update(s.environment.state);
      if (name === 'roadwork') {
        traffic.setEnabled(true);
        for (let i=0;i<24;i++) traffic.update(.05);
      }
      await s.photo({ from,to,fov,span:48 });
      if (name === 'roadwork') car.obj.visible = true;
      const boat = s.group.getObjectByName('River crossing');
      return { visible:boat?.visible, lights:boat?.getObjectByName('Running lights').visible,
        foam:boat?.getObjectByName('Wash').visible, speed:car.speed,max:car.max,
        works:s.group.getObjectByName('Temporary works').children.length };
    },{ from,to,fov,name });
    await page.waitForTimeout(350);
    await page.screenshot({ path:out+name+'.jpg',quality:96 });
    console.log(name,check);
    return check;
  }
  const [x,z] = riverPath.point(27.5);
  const boat = t => shot(t === day ? 'ferry-day':'ferry-night',t,t === day ? [x+31,7,z+12] : [x+24,7,z-17],[x,1.8,z]);
  const light = await boat(day);
  assert.ok(light.visible && light.foam && !light.lights);
  data = at(night);
  const dark = await boat(night);
  assert.ok(dark.visible && dark.lights);
  data = at(day);
  const road = await shot('roadwork',day,[102,2,-104],[109,-.5,-94]);
  assert.ok(road.works && road.max < 5 && road.speed < 5);
  const pavement = await shot('sidewalk',day,[-166,2.1,239],[-175,.05,230],55);
  assert.ok(pavement.works);
  data = {};
  const offline = await shot('river-offline',day,[-166,2.1,239],[-175,.05,230],55);
  assert.ok(!offline.works && !offline.visible && offline.max > 5);
  assert.deepEqual(errors,[]);
} finally { await browser.close(); }
