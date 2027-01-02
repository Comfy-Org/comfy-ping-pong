import assert from 'node:assert/strict';
import test from 'node:test';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { gzipSync } from 'node:zlib';
import { mkdir, mkdtemp, readFile, rm, stat, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { bytes, str, int } from './fixtures/gtfs.mjs';
import { reserve, feedback, limits, pollMs } from '../scripts/shared/trafficQuota.mjs';
import { decodeTraffic, byteLimit } from '../scripts/shared/trafficTile.mjs';
import { trafficWatcher } from '../scripts/shared/live-traffic.mjs';
import { pathToFileURL } from 'node:url';
import { publish as write } from '../scripts/norfolk-tide.mjs';
const publish = (file,data) => write(pathToFileURL(file),data);
import { Lane } from '../src/vehicles/Lane.js';
import { trafficFactors, normalizeTraffic, tilePoint, lifetime, sampleLane, trafficSegments } from '../src/cities/shared/LiveTrafficData.js';
import { inside } from '../src/cities/shared/Clip.js';
import { streetFrame } from '../src/cities/shared/StreetFrame.js';
import { busClock } from '../src/cities/shared/transit/BusClock.js';

// Same second-city projection, with two straight synthetic carriageways.
const origin = {lat:37.8974218,lon:-122.0600072};
const {busPoint} = busClock({origin,...streetFrame(-19*Math.PI/180),timeZone:'America/Los_Angeles'});
const roads = { tiles:[[13,1318,3162]], boundary:[[-10,5],[10,5],[10,-250],[-10,-250]] };
const routes = [{points:[[2,0],[2,-240]],closed:false},{points:[[-2,-240],[-2,0]],closed:false}];
const start = Date.UTC(2027,0,1,10), day = 86400000;
const json = async f => JSON.parse(await readFile(f,'utf8'));
async function setup(t) {
  await mkdir('var',{recursive:true});
  const dir = await mkdtemp(join(process.cwd(),'var','roads-'));
  t.after(() => rm(dir,{ force:true, recursive:true }));
  const usage = join(dir,'usage.json'), file = join(dir,'local.json');
  return { dir, file, usage, read:() => json(usage), amend:s => writeFile(usage,JSON.stringify(s)),
    options:{ dir, city:'a', now:start } };
}

test('shared durable reservations, exact limits, UTC month and rolling day rollover',async t => {
  const { read, amend, options, usage } = await setup(t);
  assert(reserve(options));
  assert.equal((await stat(usage)).mode & 0o777,0o600);
  const state = await read();
  assert.equal(state.months['2027-01'].vector,101);
  assert.equal(state.months['2027-01'].flowSegmentData,100);
  assert(!reserve(options));
  for (const [bucket,cap] of Object.entries(limits)) {
    state.months['2027-01'][bucket] = state.days['2027-01-01'][bucket] = cap-1;
  }
  await amend(state);
  for (const bucket of Object.keys(limits)) {
    assert(reserve({ ...options, bucket, city:'b' }));
    assert(!reserve({ ...options, bucket, city:'c' }));
  }
  for (const bucket of Object.keys(limits)) {
    assert(!reserve({ ...options, bucket, now:start+31*day }));
  }
  for (const bucket of Object.keys(limits)) {
    assert(reserve({ ...options, bucket, now:start+32*day }));
  }
  const after = await read();
  assert.deepEqual(after.months['2027-01'],limits);
  assert(!after.days['2027-01-01']);
  assert.equal(after.months['2027-02'].vector,1);
  assert(!reserve({ ...options, bucket:'new' }));
});

test('exclusive accounting across processes, after a dead owner, and fail closed on loss or corruption',async t => {
  const { options, usage, read, dir } = await setup(t);
  const url = new URL('../scripts/shared/trafficQuota.mjs',import.meta.url);
  const run = code => once(spawn(process.execPath,['--input-type=module','-e',code],{ stdio:'ignore' }),'exit');
  const results = await Promise.all(Array.from({length:8},(_,i) => run(
    `import {reserve} from '${url}';process.exit(reserve(${JSON.stringify({...options,city:'test'+i})})?0:1)`)));
  assert(results.every(([exit]) => !exit));
  assert.equal((await read()).days['2027-01-01'].vector,108);
  await run(`import {DatabaseSync} from 'node:sqlite';const db=new DatabaseSync('${dir}/usage.lock');db.exec('BEGIN EXCLUSIVE');process.kill(process.pid,'SIGKILL')`);
  assert(reserve(options));
  const next = { ...options, city:'b' };
  for (const value of ['{','{}','null']) {
    await writeFile(usage,value);
    assert(!reserve(next));
    assert.equal(await readFile(usage,'utf8'),value);
  }
  await unlink(usage);
  assert(!reserve(next));
});

test('shared Retry-After, exponential cap and isolated authorization pause',async t => {
  const { options, read } = await setup(t);
  assert(reserve(options));
  const pause = async (retry,delay) => {
    assert(feedback({ ...options,status:429,retry }));
    assert.equal((await read()).backoff.vector.until,start+delay);
    assert(!reserve({ ...options,city:'b',now:start+delay-1 }));
  };
  await pause('900',900000);
  await pause(new Date(start+1800000).toUTCString(),1800000);
  for (let i=0;i<5;i++) feedback({ ...options,status:429 });
  assert.equal((await read()).backoff.vector.delay,7200000);
  assert(reserve({ ...options, bucket:'other' }));
  const later = { ...options, now:start+7200001 };
  assert(reserve(later));
  feedback({ ...later,status:403 });
  assert(!reserve({ ...later, now:later.now+3599999 }));
  assert(reserve({ ...later, city:'b' }));
});

const vector = (ratio,closed=false) => normalizeTraffic({ traffic_level:ratio,road_closure:closed });
test('speed, density, confidence, separate closure flag and default restoration',() => {
  const normal = trafficFactors(null);
  assert.equal(vector(.3).confidence,null);
  let last = { speed:0, density:3 };
  for (let i=0;i<=100;i++) {
    const live = trafficFactors(vector(i/100));
    assert(!live.closed && live.density <= last.density && live.speed >= last.speed);
    last = live;
  }
  assert.equal(trafficFactors(vector(.95)).speed,1);
  assert.equal(trafficFactors(vector(.7)).density,1);
  assert.equal(trafficFactors(vector(.4)).density,1.7);
  assert.equal(trafficFactors(vector(0)).density,2.2);
  assert(trafficFactors(vector(0,true)).closed);
  const speeds = {currentSpeed:4,freeFlowSpeed:10};
  assert.equal(trafficFactors(normalizeTraffic({...speeds,confidence:.5})).speed,.7);
  assert.equal(trafficFactors(normalizeTraffic({...speeds,confidence:.7})).speed,.4);
  assert.equal(trafficFactors(normalizeTraffic({...speeds,confidence:.2,roadClosure:true})),normal);
  for (const row of [{}, {traffic_level:-1}, {traffic_level:NaN}, {currentSpeed:0}, {...speeds,freeFlowSpeed:0},
    {...speeds,confidence:'high'}, {...speeds,confidence:1.1}, {traffic_level:.4,road_closure:'false'}]) {
    assert.equal(trafficFactors(normalizeTraffic(row)),normal);
  }
});

// A synthetic MVT with a negative margin, a double and a boolean.
const tile = [0,0,0], boundary = [[0,-5],[20,-5],[20,5],[0,5]], project = (lat,lon) => [lon,lat];
function fixture(type='Local road', closed=false) {
  const double = Buffer.alloc(8);
  double.writeDoubleLE(closed ? 0 : .375);
  const keys = ['road_type','traffic_level','traffic_road_coverage','road_closure'];
  return Uint8Array.from(bytes(3, str(1,'Traffic flow'), int(15,2), int(5,40),
    ...keys.map(key=>str(3,key)), bytes(4,str(1,type)), bytes(4,[25,...double]),
    bytes(4,str(1,'one_side')), bytes(4,int(7,1)),
    bytes(2,bytes(2,[0,0,1,1,2,2,...closed?[3,3]:[]]),int(3,2),bytes(4,[9,1,40,10,52,0]))));
}
const empty = Uint8Array.from(bytes(3,str(1,'empty')));
test('MVT doubles, gzipped margins, non-public roads, clipping, duplicates and empty success',() => {
  const decode = data => decodeTraffic(data,tile,{ project,boundary });
  const { segments } = decode(gzipSync(fixture()));
  assert.equal(segments[0].ratio,.375);
  assert.deepEqual(segments[0].line,[0,0,20,0]);
  assert(decode(fixture('Minor local road',true)).segments[0].closed);
  for (const kind of ['Parking road','Non public road']) assert.equal(decode(fixture(kind)).segments.length,0);
  assert.equal(decode(empty).segments.length,0);
  assert.throws(()=>decode(empty.slice(1)));
  const saved = { fetchedAt:start, expiresAt:start+lifetime, segments };
  assert.equal(trafficSegments([saved,saved],start).length,1);
  assert.equal(trafficSegments([saved],start+lifetime).length,0);
});

test('XYZ round trip to the local street frame and directional sampling along both Main lanes',() => {
  const [[z,x,y]] = roads.tiles, n = 2**z, { lat,lon } = origin;
  const u = (n*(lon+180)/360-x)*4096, v = (n*(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2-y)*4096;
  assert(u>0 && u<4096 && v>0 && v<4096);
  assert(Math.hypot(...tilePoint(roads.tiles[0],4096,u,v,busPoint))<.001);
  const [north,south] = routes.map(config => new Lane(config));
  const link = { line:[2,-30,2,-130], coverage:'one_side', ...vector(.4) };
  const reverse = { line:[2,-130,2,-30], coverage:'full', ...vector(0,true) };
  const links = [link,reverse,{...reverse,line:[-50,-80,50,-80]}];
  assert.equal(sampleLane(north,links).at(80).speed,.4);
  assert.equal(sampleLane(north,links).at(200).speed,1);
  assert.equal(sampleLane(south,links).at(south.length-80).closed,true);
  assert.equal(sampleLane(south,[link]).closures.length,0);
  assert.equal(sampleLane(north,[{...link,grade:6}]).at(80).speed,1);
  assert.equal(sampleLane(north,[link,{...link,...vector(0,true)}]).at(80).speed,1);
  assert(routes.every(r=>r.points.every(p=>inside(roads.boundary,p))));
});

test('watcher reserves before GET, persists intervals, restores builds, expires under cap and never leaks secrets',async t => {
  const { dir, read, amend, file } = await setup(t);
  let now = start, calls = 0;
  const secret = 'random-placeholder-secret', logs = [], meter = [];
  let reserved = false, correct = false;
  const opts = { dir, file, city:'fixture', tiles:[tile], project,boundary, publish, key:async()=>secret,
    clock:()=>now, record:(id,sample)=>meter.push([id,sample]), log:text=>logs.push(text),
    request:async (url,params) => {
      calls++;
      reserved = (await read()).days['2027-01-01'].vector === 100+calls;
      correct = url.origin === 'https://api.tomtom.com' && params.redirect === 'error' && params.signal &&
        url.searchParams.get('key') === secret;
      if (calls===2) throw Error(String(url));
      return new Response(fixture());
    } };
  await trafficWatcher({...opts,key:async()=>null})();
  assert.equal(calls,0);
  const tick = trafficWatcher(opts);
  await Promise.all([tick(),tick()]);
  assert(reserved && correct);
  const first = await json(file);
  assert.equal(first.status,'live');
  assert.equal(meter[0][1].bytes,fixture().length);
  assert.equal(meter[0][1].records,1);
  await unlink(file);
  await tick();
  assert.deepEqual(await json(file),first);
  now += pollMs-1;
  await trafficWatcher(opts)();
  assert.equal(calls,1);
  now++;
  await tick();
  assert.equal(calls,2);
  assert.deepEqual(await json(file),first);
  assert.equal((await read()).months['2027-01'].vector,102);
  const full = await read();
  full.months['2027-01'].vector = full.days['2027-01-01'].vector = limits.vector;
  await amend(full);
  now += pollMs;
  await tick();
  assert.equal(calls,2);
  assert.equal((await json(file)).status,'unavailable');
  assert(!JSON.stringify([logs,meter,first,await read()]).includes(secret));
  assert(!JSON.stringify(await json(file)).includes('line'));
});

test('one failed tile cannot clear its neighbour, an empty tile clears only its own coverage',async t => {
  const { dir,file,read } = await setup(t);
  let time = start, i = 0;
  const inputs = [fixture(),fixture(),empty,null,fixture(),null];
  const tick = trafficWatcher({ dir,file,city:'fixture',tiles:[tile,[0,0,0]],project,boundary,publish,
    key:async()=>'fixture',clock:()=>time,request:async()=>{
      const data = inputs[i++];
      return data ? new Response(data) : new Response('',{ status:503 });
    } });
  await tick();
  time += pollMs;
  await tick();
  const result = await json(file);
  assert.equal(result.tiles[0].segments.length,0);
  assert.equal(result.tiles[1].fetchedAt,start);
  time += pollMs;
  await tick();
  assert.equal((await json(file)).status,'partial');
  assert.equal((await read()).months['2027-01'].vector,106);
});

test('shared rate limits interrupt tile batches, cap responses and leave unauthenticated feeds offline',async t => {
  const { dir,file,read } = await setup(t);
  let calls = 0, now = start;
  const logs = [];
  const opts = { dir,file,city:'a',tiles:[tile,tile],project,boundary,publish, log:s=>logs.push(s),
    key:async()=>'placeholder',clock:()=>now,request:async()=>{
      calls++;
      if (calls===1) return new Response('',{ status:429,headers:{'Retry-After':'1800'} });
      if (calls===2) return new Response('',{ status:401 });
      return new Response(Buffer.alloc(byteLimit+1));
    } };
  await trafficWatcher(opts)();
  const other = trafficWatcher({...opts,city:'b'});
  now += pollMs;
  await other();
  assert.equal(calls,1);
  now += 2*pollMs;
  await other();
  assert.equal(calls,2);
  assert.deepEqual(logs,['Road flow authorization unavailable']);
  now += pollMs;
  await other();
  assert.equal(calls,2);
  await trafficWatcher(opts)();
  assert.equal(calls,4);
  assert.equal((await read()).months['2027-01'].vector,104);
  assert.equal((await json(file)).status,'unavailable');
});

test('the same tile projection works in the second city without fetching its feeds',async () => {
  const { busPoint: project } = await import('../src/cities/norfolk/BusClock.js');
  const u = ((-76.2869+180)/360*8192-2360)*4096;
  const v = ((1-Math.asinh(Math.tan(36.8529*Math.PI/180))/Math.PI)*4096-3192)*4096;
  assert(Math.hypot(...tilePoint([13,2360,3192],4096,u,v,project))<.001);
});

test('a closure clears occupied lanes, blocks entry and independently expires, with correct pool visibility', async t => {
  const { Group,Mesh,PerspectiveCamera } = await import('three');
  const { liveTraffic } = await import('../src/cities/shared/LiveTraffic.js');
  const { Traffic } = await import('../src/vehicles/Traffic.js');
  const parent = new Group(), camera = new PerspectiveCamera(90,2,.1,800);
  camera.position.set(0,2,30);
  camera.updateMatrixWorld();
  let now = start, mesh, site, closed = true, ratio = 0, disconnected = false;
  const open = [[-5,40],[5,40],[5,-250],[-5,-250]];
  const flow = liveTraffic({ city:'a',camera, clock:()=>now, file:'local.json', boundary:open, cap:4,
    crossings:[{ pts:[[-5,-60],[5,-60]],width:3 }],
    barriers:sites => {
      assert.equal(sites.length,1);
      site = sites[0];
      mesh = new Mesh();
      parent.add(mesh);
      return mesh;
    } });
  t.mock.method(globalThis,'fetch',async () => {
    if (disconnected) throw Error();
    const row = { line:closed?[0,-60,0,-100]:[0,0,0,-240], ...vector(ratio,closed), coverage:'one_side' };
    return Response.json({ version:1,city:'a',status:'live',
      tiles:[{fetchedAt:now,expiresAt:now+lifetime,segments:[row]}] });
  });
  const fleet = new Traffic(parent,[{ points:[[0,0],[0,-240]],closed:false,fleet:[{at:32},{at:70}] }],{flow});
  const advance = n => {for (let i=0;i<n;i++) fleet.update(.1);};
  const poll = async () => {advance(1);await new Promise(setImmediate);};
  await poll();
  assert(site.s < 58);
  const [approach,inside] = fleet.vehicles;
  for (let i=0;i<85;i++) {
    advance(1);
    assert(!approach.obj.visible || approach.s<site.s || approach.s>100);
  }
  assert(inside.s>100);
  assert.equal(fleet.routes[0].queue.length,fleet.vehicles.length);
  fleet.setEnabled(false);
  assert(parent.children.every(o=>!o.visible));
  fleet.setEnabled(true);
  assert(mesh.visible);
  disconnected = true;
  now += lifetime;
  await poll();
  assert(!mesh.parent);
  advance(50);
  assert.equal(fleet.vehicles.length,2);
  disconnected = closed = false;
  now += pollMs;
  await poll();
  advance(100);
  assert.equal(fleet.vehicles.length,4);
  now += pollMs;
  ratio = 1;
  await poll();
  advance(100);
  assert.equal(fleet.vehicles.length,1);
  fleet.setEnabled(false);
  fleet.setEnabled(true);
  assert.equal(parent.children.filter(o=>o.visible).length,1);
  assert.equal(fleet.routes[0].queue.length,1);
  fleet.dispose();
  assert.equal(parent.children.length,0);
});
