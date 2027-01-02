// Isolated photo checks. All overrides belong to this one browser context.
// Replay the local NOAA prediction at both extrema when available.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { launch, URL } from './env.mjs';
import { size } from '../src/cities/shared/Radar.js';
import { parseOrbit } from '../src/cities/shared/Orbit.js';
import { toward, WALK } from '../src/cities/norfolk/frame.js';
import { tle } from './fixtures/norfolk-sky.mjs';

const dir = 'var/norfolk-environment';
await mkdir(dir,{ recursive:true });
const browser = await launch();
try {
  const page = await browser.newPage({ viewport:{ width:1440,height:900 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message.slice(0,600)));
  page.on('console', m => { if (m.type()==='error') errors.push(m.text().slice(0,800)); });
  const noon = Date.parse('2027-01-01T17:00Z'), night = Date.parse('2027-01-02T03:00Z');
  let data = {};
  const offline = { status:'offline',stale:true };
  const local = await page.request.get(URL+'__currents.json').then(r => r.json()).catch(() => null);
  await page.clock.setFixedTime(new Date(noon));
  await page.route(/__(weather|water|radar|air|currents|outages|iss)\.json$/, route => {
    const key = /__(\w+)\.json$/.exec(route.request().url())[1];
    return route.fulfill({ json:data[key] ?? offline });
  });
  await page.goto(URL+'?city=norfolk&npcs=0&traffic=0');
  await page.click('[data-a=ai]');
  await page.waitForFunction(() => window.game && !game.curtain && game.explore?.active &&
    !game.explore.cinematic && game.explore.world==='lobby',null,{timeout:120000});

  async function shot(name, now, view, feeds) {
    const stamp = { sourceAt:now,fetchedAt:now,status:'live' };
    data = feeds ? { weather:{ ...stamp, source:'observation',cloud:.02,rain:0,wind:4,bearing:240,visibility:16000 },
      water:{ ...stamp,feet:1.4 }, ...feeds } : {};
    await page.clock.setFixedTime(new Date(now));
    const result = await page.evaluate(async view => {
      const world = game.explore.lobby, env = world.environment;
      await env.poll();
      env.update(3600);
      await world.photo(view);
      env.update(.1);
      const leaves = world.group.getObjectByName('Channel drift'), mist = world.group.getObjectByName('Sea smoke');
      const u = world.daylight.sky.material.uniforms;
      const positions = () => leaves.visible ? Array.from({length:leaves.count},(_,i) =>
        [leaves.instanceMatrix.array[i*16+12],leaves.instanceMatrix.array[i*16+14]]) : [];
      const before = positions();
      env.update(.2);
      const after = positions();
      return { haze:u.uAir.value, smoke:u.uSmoke.value, light:u.uLight.value, rain:env.state.rain,
        wet:env.state.wetness, mist:mist.visible, before, after, sun:world.daylight.sun.intensity };
    },view);
    await page.screenshot({path:dir+'/live-sky-'+name+'.jpg',quality:95});
    assert.equal(errors.length,0,errors.slice(0,2).join('\n'));
    console.log(name,'rain',result.rain,'light',result.light,'leaves',result.before.length,'mist',result.mist);
    return result;
  }

  const plaza = { from:[-121,22,116],to:[23,24,-17],fov:54 };
  const grid = Array.from({length:size*size},(_,i) => {
    const x=i%size-(size-1)/2, y=Math.floor(i/size)-(size-1)/2;
    return Math.round(46*Math.exp(-((x+3+y*.22)**2)/22));
  });
  const rain = await shot('radar',noon,plaza,{radar:{grid,sourceAt:noon,fetchedAt:noon,status:'live'}});
  assert(rain.rain>.15 && rain.wet>.25);
  const river = { from:[-246,1.2,1093],to:[-252,-1.35,1082],fov:55 };
  for (const sign of [1,-1]) {
    const event = local?.events?.slice(0,-1).find(e => e.speed*sign>.04 && [13,14,15,16,17,18,19].includes(new Date(e.at).getUTCHours()));
    const now = event?.at ?? noon;
    const currents = event ? local : {status:'live',events:[
      {at:now,speed:.27*sign,bearing:sign===1?120:295},{at:now+7200000,speed:0,bearing:120}]};
    console.log(currents.station ?? 'fixture',new Date(now).toISOString());
    const {before,after} = await shot(sign===1?'current-flood':'current-ebb',now,river,{currents});
    assert(before.length>0);
    assert(before.every(([x,z])=>x>=WALK.minX && x<=WALK.maxX && z>=WALK.minZ && z<=WALK.maxZ));
    assert(after.some(([x],i)=>(x-before[i][0])*sign>.001));
  }
  const morning = Date.parse('2027-01-02T12:00Z');
  const steam = await shot('sea-smoke',morning,{from:[-256,1.5,1095],to:[-297,1,1060],fov:48},{currents:{ status:'partial',events:[],
    air:{sourceAt:morning,value:-3},water:{sourceAt:morning,value:12} }});
  assert(steam.mist && !steam.before.length);
  const pass = Date.parse('2027-01-02T11:08Z'), from=[120,23,0];
  const to = toward(233.6,16).map((v,i)=>from[i]+v*160);
  const station = await shot('iss',pass,{from,to,fov:28},{iss:parseOrbit(tle,pass)});
  assert(station.light>.6);
  const skyline = { from:[150,74,-158],to:[-90,35,469],fov:43 };
  const haze = await shot('air-haze',noon,skyline,{air:{aqi:187,sourceAt:noon,fetchedAt:noon}});
  assert(haze.haze>.7 && haze.smoke===0 && !haze.light);
  const street = {from:[-168,2.1,165],to:[-170,4,240],fov:54};
  const out = await shot('outage',night,street,{outages:{points:[[-168,188]],areas:[],sourceAt:night,fetchedAt:night}});
  const restored = await shot('restored',night,street,{});
  assert.equal(out.sun,restored.sun);
  const base = await shot('offline',noon,skyline);
  assert(!base.rain && !base.before.length && !base.mist && !base.light && base.haze<.001);
} finally {
  await browser.close();
}
