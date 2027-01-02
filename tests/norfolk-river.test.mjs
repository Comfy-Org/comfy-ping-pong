import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { zipSync, strToU8 } from 'three/addons/libs/fflate.module.js';
import { busPoint, serviceDays } from '../src/cities/norfolk/BusClock.js';
import { riverPath } from '../src/cities/norfolk/RiverRoute.js';
import { waterfront, shore, outline } from '../src/cities/norfolk/WaterfrontLayout.js';
import { across } from '../src/cities/shared/Polygon.js';
import { ferryRuns, validFerry } from '../src/cities/shared/RiverService.js';
import { visibleWork, opening, roadAge, permitAge } from '../src/cities/shared/StreetEvents.js';
import { ferryTimetable } from '../scripts/norfolk-ferry.mjs';
import { publish, refreshSchedules } from '../scripts/norfolk-tide.mjs';
import { streetFeeds as config } from '../scripts/norfolk-streets.mjs';
import { projectPoint, roadEvents, permits, permitKind } from '../scripts/shared/streetEvents.mjs';
import { ferryWatcher, streetWatcher } from '../scripts/shared/streetWatcher.mjs';

const now = Date.parse('2027-01-01T17:00:00Z');
const localDay = iso => serviceDays(Date.parse(iso)/1000);
function archive() {
  const csv = {
    agency:'agency_timezone\nAmerica/New_York',
    feed_info:'feed_start_date,feed_end_date\n20270101,20271231',
    routes:'route_id,route_type\n90,4\n090,4\n091,3',
    trips:'route_id,service_id,trip_id,direction_id,shape_id\n090,regular,loop,0,0900001\n090,special,part,0,0900002\n90,special,other,0,0900002',
    stops:'stop_id,stop_lat,stop_lon\nF001, 36.843292, -76.290922\nF002, 36.835202, -76.296357\nF003, 36.838848, -76.296165',
    shapes:'shape_id,shape_pt_sequence,shape_pt_lat,shape_pt_lon\n0900001,2,36.835202,-76.296357\n0900001,1,36.843292,-76.290922\n0900001,3,36.838848,-76.296165\n0900001,4,36.843292,-76.290922\n0900002,1,36.843292,-76.290922\n0900002,2,36.835202,-76.296357',
    calendar:'service_id,start_date,end_date,sunday,monday,tuesday,wednesday,thursday,friday,saturday\nregular,20270101,20271231,1,1,1,1,1,1,1',
    calendar_dates:'service_id,date,exception_type\nregular,20270101,2\nspecial,20270101,1',
    stop_times:'trip_id,stop_id,stop_sequence,arrival_time,departure_time\n'+[
      ['loop','F002',2,'12:15:00'],['loop','F001',1,'12:00:00'],['loop','F003',3,'12:20:00'],
      ['loop','F001',4,'12:30:00'],['part','F001',1,'25:55:00'],['part','F002',2,'26:10:00'],
      ['other','F001',1,'12:00:00'],['other','F002',2,'12:10:00'],
    ].map(row => [...row,row[3]].join(',')).join('\n'),
  };
  return zipSync(Object.fromEntries(Object.entries(csv).map(([k,v]) => [k+'.txt',strToU8(v)])));
}

test('leading zero route, partial and loop calls, holiday overrides, extended hours and DST', () => {
  const schedule = ferryTimetable(archive());
  assert.equal(schedule.legs.length,3);
  assert.deepEqual(schedule.legs.map(l => l.inbound),[false,true,false]);
  assert.ok(schedule.legs[0].distance > 950 && schedule.legs[0].distance < 1100);
  const at = iso => ferryRuns(schedule,localDay(iso));
  assert.deepEqual(at('2027-01-01T12:00:05-05:00'),[]);
  assert.equal(at('2027-01-02T01:55:01-05:00').length,1);
  assert.equal(at('2027-01-02T02:10:00-05:00').length,0);
  assert.equal(at('2027-01-02T12:00:00-05:00')[0].station,0);
  assert.ok(at('2027-01-02T12:29:59-05:00')[0].station < 2);
  assert.deepEqual(at('2027-01-02T12:17:00-05:00'),[]);
  assert.equal(at('2027-03-14T16:00:01Z').length,1);
  assert.equal(at('2027-11-07T17:00:01Z').length,1);
  assert.equal(validFerry(schedule,localDay('2028-01-02T17:00:00Z')),false);
});

test('the entire hull and wash clear both banks, piers, breakwater and museum in both directions', () => {
  const water = [...outline([[-2450,-1250],[-1340,-450],[-944,300]]),...shore,
    ...outline([[630,1210],[1210,2150],[-2450,2150]])];
  const inside = (ring,x,z) => across(ring,z).some(([a,b]) => x >= a && x <= b);
  const length = riverPath.length;
  assert.ok(length > 100 && length < 130);
  assert.equal(riverPath.pose(length+.01,false),undefined);
  for (const inbound of [false,true]) for (let i=0;i<=Math.ceil(length);i++) {
    const { x,z,heading } = riverPath.pose(Math.min(i,length),inbound);
    const u = Math.sin(heading), v = Math.cos(heading);
    for (const a of [-19,-12,0,10.5]) for (const b of [-7.5,0,7.5]) {
      const px = x+a*u+b*v, pz = z+a*v-b*u;
      assert.ok(inside(water,px,pz));
      assert.ok(!waterfront.buildings.some(r => inside(r,px,pz)));
      for (const { pts,width } of waterfront.decks) for (let j=1;j<pts.length;j++) {
        const [e,n] = pts[j-1], dx=pts[j][0]-e, dz=pts[j][1]-n;
        const f = Math.min(1,Math.max(0,((px-e)*dx+(pz-n)*dz)/(dx*dx+dz*dz)));
        assert.ok(Math.hypot(px-e-dx*f,pz-n-dz*f) > width/2);
      }
    }
  }
});

const point = (x,y) => ({ type:'Point',coordinates:[x,y] });
const here = point(-76.2869,36.8529);
const street = point(-76.2862,36.8541);
const collection = (...features) => ({ type:'FeatureCollection',features });
const feature = (properties = {},geometry = street,id = 1) => ({ type:'Feature',id,properties,geometry });
const dates = { start:now/1000-60,end:now/1000+60 };
const parse = (layer,...rows) => roadEvents(layer,collection(...rows),config,now).records;

test('project longitude first, never clamp invalid or outlying records onto the map', () => {
  const project = g => projectPoint(g,busPoint);
  assert.equal(Math.hypot(...project(here)),0);
  const [x,z] = project(point(-76.290922,36.843292));
  assert.ok(Math.abs(x-78.224)<.01 && Math.abs(z-1123.984)<.01);
  for (const p of [null,point(null,4),point(12,NaN),point(0,124)]) assert.equal(project(p),undefined);
  for (const p of [point(36.8529,-76.2869),point(-76.2861,36.8414),point(-76.298,36.845)])
    assert.deepEqual(parse('minor',feature({},p)),[]);
});

test('independent event collections, valid empty, invalid schema, third parties, expiry and duplicates', () => {
  assert.deepEqual(parse('minor'),[]);
  assert.throws(() => roadEvents('minor',{ features:[] },config,now));
  assert.throws(() => roadEvents('work',collection(null).features,config,now));
  for (const layer of ['major','minor','work']) {
    const row = feature({ ...dates,message_511:'left lane closed' });
    const records = parse(layer,null,feature({},null),row,row);
    assert.equal(records.length,1);
    assert.equal(records[0].closed,true);
    assert.equal(records[0].side,'left');
    assert.doesNotMatch(JSON.stringify(records),/message|route|location|left lane/);
    assert.deepEqual(parse(layer,feature({ ...dates,source:'Waze' }),feature({ ...dates,provider:'INRIX' })),[]);
  }
  for (const times of [{}, { ...dates,start:now/1000+20 },{ ...dates,end:now/1000 }])
    assert.deepEqual(parse('work',feature(times)),[]);
  const layer = { status:'live',fetchedAt:now,records:parse('work',feature(dates)) };
  const roads = { status:'live',layers:{ work:layer } };
  assert.equal(visibleWork(roads,layer,now,8).length,1);
  assert.deepEqual(visibleWork(roads,null,now+60000,8),[]);
  assert.deepEqual(visibleWork(roads,null,now+roadAge,8),[]);
});

test('only the designated bridge reports an operation window, never a placement', () => {
  const state = (status,extra) => parse('bridges',feature({ ...dates,status,...extra },point(-76.2861,36.8414),'berkley'))[0];
  assert.equal(opening(state('none'),now),false);
  assert.equal(opening(state('scheduled',{ start:null }),now),false);
  assert.equal(opening(state('scheduled'),now),true);
  assert.equal(opening(state('scheduled'),now+60000),false);
  assert.equal(opening(state('active'),now),true);
  assert.equal(opening(state('scheduled',{ message_511:'No scheduled openings within 30 hours' }),now),false);
  assert.equal(state('open').x,undefined);
});

const row = { type:'Closure', permit_kind:'Sidewalk Closure', coordinates:street,
  start_date:'2027-01-01T00:00:00.000',end_date:'2027-01-01T00:00:00.000' };
test('civil permits include their final day, exclude private metadata, reject invalid placements and non-work', () => {
  const { records } = permits([row,{ ...row,coordinates:null },{ ...row,coordinates:point(-76.2861,36.8414) },
    { ...row,start_date:'2027-01-01T13:00:00' },{ ...row,end_date:'2027-01-01T11:59:00' },
    { ...row,applicant_name:true,contractor:true,permit_number:true }],config,now);
  assert.equal(records.length,1);
  assert.deepEqual(Object.keys(records[0]).sort(),['end','heading','kind','start','x','z']);
  assert.equal(records[0].end,Date.parse('2027-01-02T05:00:00Z'));
  assert.equal(visibleWork(null,{ status:'live',records,fetchedAt:now },now+permitAge,8).length,0);
  assert.equal(config.calendar.instant('2027-03-14',true)-config.calendar.instant('2027-03-14'),23*3600000);
  for (const kind of ['Temporary Parking','Portable Storage','Driveway','Annual Crane']) assert.equal(permitKind('General',kind),undefined);
  for (const [kind,want] of [['Lane Closure','lane'],['Covered Walkway','scaffold'],['Excavation','utility']])
    assert.equal(permitKind('Row',kind),want);
});

async function setup(t) {
  await mkdir('var',{ recursive:true });
  const cache = pathToFileURL(await mkdtemp('var/river-check-')+'/');
  t.after(() => rm(cache,{ recursive:true,force:true }));
  t.mock.method(console,'warn',() => {});
  return { cache,dist:new URL('dist/',cache),publish,clock:() => now };
}
const json = async (dir,name) => JSON.parse(await readFile(new URL('__'+name+'.json',dir),'utf8'));

test('a timeout isolates one layer, cached snapshots restore after a build, retry deadlines survive restart', async t => {
  const f = await setup(t);
  let time = now, calls = 0;
  const request = async (url,options) => {
    calls++;
    assert.ok(options.headers['User-Agent'] && options.signal);
    if (url === config.urls.minor) throw Error('timeout');
    if (url === config.urls.bridges) return new Response(null,{ status:429, headers:{ 'Retry-After':'900' } });
    if (url instanceof URL) {
      assert.ok(!/applicant|contractor|fee|number/.test(url.search));
      assert.ok(url.searchParams.get('$where').includes('2027-01-01'));
      return Response.json([row]);
    }
    return Response.json(collection(feature(dates)));
  };
  const start = () => streetWatcher(config,{ ...f,clock:() => time,request });
  const tick = start();
  await Promise.all([tick(),tick()]);
  const data = await json(f.dist,'roadwork');
  assert.equal(data.layers.major.count,1);
  assert.equal(data.layers.work.count,0);
  assert.equal(data.layers.minor.status,'offline');
  assert.equal(data.layers.bridges.status,'offline');
  assert.equal((await json(f.dist,'permits')).count,1);
  await rm(f.dist,{ recursive:true });
  await start()();
  assert.equal(calls,5);
  assert.equal((await json(f.dist,'roadwork')).status,'live');
  assert.equal((await json(f.dist,'roadwork')).layers.work.count,0);
  assert.doesNotMatch(JSON.stringify(data), /"key"/);
  time += 180001;
  await start()();
  assert.equal(calls,8);
});

test('an incomplete second permit page invalidates the whole refresh', async t => {
  const f = await setup(t);
  let pages=0;
  const request = async url => {
    if (!(url instanceof URL)) return Response.json(collection());
    pages++;
    return Response.json(pages === 1 ? Array(1000).fill({ ...row,coordinates:null }) : { error:true });
  };
  await streetWatcher(config,{ ...f,request })();
  assert.equal(pages,2);
  assert.deepEqual((await json(f.dist,'permits')).records,[]);
  assert.equal((await json(f.dist,'permits')).status,'offline');
  assert.equal((await json(f.dist,'roadwork')).status,'live');
});

test('single shared archive, independent startup and hourly retry with a valid last good schedule', async t => {
  const f = await setup(t);
  let calls=0, time=now;
  const download = async () => { calls++; return calls === 1 ? archive() : new Uint8Array(); };
  const start = () => ferryWatcher({ ...f,clock:() => time,serviceDays,download,decode:ferryTimetable });
  const shared = download();
  const tables = [{},{}].map((state,i) => [state,new URL('table'+i,f.cache),() => [1]]);
  await Promise.all([start()(shared),refreshSchedules(tables,{ start:time,shared })]);
  assert.equal(calls,1);
  assert.ok(tables.every(([s]) => s.data.length));
  await rm(f.dist,{ recursive:true });
  await start()();
  assert.equal(calls,1);
  assert.equal((await json(f.dist,'ferry')).status,'scheduled');
  time += 86400001;
  await start()();
  time += 3600000-1;
  await start()();
  assert.equal(calls,2);
  assert.equal((await json(f.dist,'ferry')).status,'scheduled');
  time += 86400000*370;
  await start()();
  assert.equal((await json(f.dist,'ferry')).status,'offline');
});
