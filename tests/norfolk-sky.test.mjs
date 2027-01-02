import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';
import { publish } from '../scripts/norfolk-tide.mjs';
import { localSky, skyFeeds } from '../scripts/norfolk-sky.mjs';
import { clusteredOutages, summaryTime } from '../scripts/shared/skySources.mjs';
import { environmentData, minute, fair } from '../src/cities/shared/EnvironmentData.js';
import { parseOrbit, observer } from '../src/cities/shared/Orbit.js';
import { radarPng } from '../src/cities/shared/RadarPng.js';
import { radarTiles, reflectivity, radarMotion, tileGrid, radarWeather, size } from '../src/cities/shared/Radar.js';
import { airFile, airObservation, airEffects } from '../src/cities/shared/SkyAirData.js';
import { currentAt, predictions, temperature, seaSmoke, outageTile, outageTiles } from '../src/cities/shared/SkyWaterAirData.js';
import { inside } from '../src/cities/shared/Clip.js';
import { tle } from './fixtures/norfolk-sky.mjs';

const location = { latitude:37.9006, longitude:-122.0618, timeZone:'America/Los_Angeles' };
const { sunPosition } = environmentData(location);
const now = Date.parse('2027-01-01T20:27:36Z');
const stamp = { sourceAt:now, fetchedAt:now };
const near = (a,b,tolerance=.01) => assert(Math.abs(a-b)<tolerance, a+' vs '+b);

function png(indexed=false) {
  function chunk(type, data) {
    const bytes = Buffer.alloc(data.length+12);
    bytes.writeUInt32BE(data.length);
    bytes.write(type,4);
    bytes.set(data,8);
    bytes.writeUInt32BE(crc32(bytes.subarray(4,-4)),bytes.length-4);
    return bytes;
  }
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a','hex'),
    chunk('IHDR',[0,0,0,2,0,0,0,1,indexed?1:8,indexed?3:6,0,0,0]),
    ...(indexed ? [chunk('PLTE',[241,0,0,14,174,19]),chunk('tRNS',[0,255])] : []),
    chunk('IDAT',deflateSync(Buffer.from(indexed ? [0,64] : [1,241,0,0,255,0,0,0,1]))),
    chunk('IEND',[]),
  ]);
}

test('IEM XYZ orientation, edge tiles, indexed transparency, RGBA Sub filter and dBZ',()=>{
  assert.deepEqual(radarTiles(skyFeeds.location).map(t => t.id),['9/147/199']);
  const tiles=radarTiles(location);
  assert.deepEqual(tiles.map(t=>t.id),['9/82/197']);
  near(tiles[0].x,.401); near(tiles[0].y,.672);
  assert.equal(radarTiles({latitude:0,longitude:0}).length,4);
  const image=radarPng(png(true)), rgba=radarPng(png());
  assert.deepEqual([...image.data],[241,0,0,0,14,174,19,255]);
  assert.deepEqual([...rgba.data],[241,0,0,255,241,0,0,0]);
  assert.equal(reflectivity(241,0,0,0),0);
  assert.equal(reflectivity(241,0,0,255),50.5);
  assert.equal(reflectivity(97,186,216,255),15.5);
  const grid=tileGrid({x:.25,y:.25,km:4},image);
  assert.equal(grid[19*size+20],25.5);
  assert.equal(grid[19*size+18],0);
  const corrupt=png(); corrupt[30]^=1;
  assert.throws(()=>radarPng(corrupt));
  assert.throws(()=>radarPng(png().subarray(0,-10)));
});

test('radar drift follows strong echoes, falls back to wind and leaves station drizzle intact',()=>{
  const grid=Array(size*size).fill(0), after=grid.slice();
  const base={...fair,wind:10,bearing:270,rain:.12};
  const read=(minutes,fields={})=>radarWeather({...stamp,grid,...fields},now+minutes*minute,base);
  assert.equal(read(0).rain,.12);
  const mid=18*size+18;
  grid[mid]=9;
  assert.equal(read(0).rain,.12);
  grid[mid]=46;
  assert.equal(read(0).rain,1);
  assert.equal(read(0).cloud,1);
  near(read(29).offset[0],2);
  assert.equal(read(31),base);
  assert.equal(read(0,{status:'offline'}),base);
  assert.equal(read(0,{motion:{}}),base);
  assert.equal(read(0,{grid:[]}),base);
  assert.equal(radarMotion(grid,grid,5*minute),null);
  grid.fill(0);
  for(let i=0;i<12;i++) {
    const k=(9+i)*size+11+i%5;
    grid[k]=after[k+2-size]=26+i;
  }
  const motion=radarMotion(grid,after,5*minute);
  assert.deepEqual(motion,[24,-12]);
  assert.deepEqual(read(5,{motion}).offset,[2,-1]);
  assert.equal(radarMotion(grid,after,13*minute),null);
});

test('SGP4 subpoint, Walnut Creek and Norfolk passes using the same two lines',()=>{
  const orbit=parseOrbit(tle,now), track=observer(location,sunPosition);
  const sub=track(orbit,now);
  near(sub.latitude,-27.45); near(sub.longitude,-35.55); near(sub.height,427,1);
  assert(sub.elevation<0 && !sub.visible);
  const pass=Date.parse('2027-01-02T14:14Z'), view=track(orbit,pass);
  near(view.elevation,15.1,.2); near(view.azimuth,226.1,.2); near(view.sun,-13.5,.2);
  assert(view.sunlit && view.visible);
  const norfolk=skyFeeds.location;
  const east=observer(norfolk,environmentData(norfolk).sunPosition)(orbit,Date.parse('2027-01-02T11:08Z'));
  near(east.elevation,19.3,.2); near(east.azimuth,233.6,.2);
  near(east.sun,-13.7,.2);
  assert(east.sunlit && east.visible);
  const shadow=track(orbit,Date.parse('2027-01-02T06:03:36Z'));
  assert(shadow.elevation>10 && !shadow.sunlit && !shadow.visible);
  assert(!observer(location,()=>({elevation:10}))(orbit,pass).visible);
  assert.equal(track({...orbit,sourceAt:now},pass),null);
  assert.equal(track(orbit,now+14*86400000),null);
  assert.equal(track({lines:['bad'],sourceAt:now},now),null);
  for (const bad of [tle.replace('9994','9995'),tle.slice(0,-1)+'2',tle.replaceAll('25544','25454'),'unchanged'])
    assert.throws(()=>parseOrbit(bad,now));
  assert.throws(()=>parseOrbit(tle,now+14*86400000));
});

const header='"SiteName","Latitude","Longitude","StateName","AQSID","ValidDate","ValidTime","PM25_AQI","OZONE_AQI","SO2_AQI"';
const row='"Coastal, VA",36.85555,-76.30135,VA,"517100024",01/01/2027,19:00,';
const csv=header+'\r\n'+row+'123,41,152';

test('AirNow UTC rollover, state, monitor, coordinates, missing values and maximum pollutant',()=>{
  assert.equal(airFile(Date.parse('2027-01-01T00:45Z'),1),'2026/20261231/HourlyAQObs_2026123123.dat');
  const read=text=>airObservation(text,skyFeeds.monitor,now);
  const data=read(csv);
  assert.deepEqual(data,{aqi:152,pm25:123,count:1,sourceAt:Date.parse('2027-01-01T19:00Z')});
  for (const bad of [csv.replace('0024','0025'),csv.replace(',VA,',',CA,'),csv.replace('36.85555','36.98'),
    csv.replace('19:00','16:00'),header+'\n'+row+'-1,,bad']) assert.throws(()=>read(bad));
  const zero=read(header+'\n'+row+',0,');
  assert.equal(zero.aqi,0);
  const air={...data,fetchedAt:now};
  assert(airEffects(air,now).haze>.5);
  for (const v of [{...air,aqi:50},{...air,stale:true},null]) assert.equal(airEffects(v,now).haze,0);
  assert.equal(airEffects(air,now+181*minute).haze,0);
});

const cp = [['19:00','flood','32'],['21:00','slack','0'],['23:00','ebb','-40']].map(([t,Type,Velocity_Major]) =>
  ({ Time:'2027-01-01 '+t, Type, Velocity_Major, units:'meters, cm/s',meanEbbDir:'295',meanFloodDir:'120' }));
const body={current_predictions:{cp}};
const start=Date.parse('2027-01-01T19:00Z');
const measured=v => ({data:[{t:'2027-01-01 20:25',v}]});

test('signed metric extrema ease to slack, then reverse without extrapolating',()=>{
  const data=predictions(body,now,'primary');
  const at=h=>currentAt(data,start+h*60*minute);
  near(at(0).speed,.32); near(at(1).speed,.16);
  assert.equal(at(1).bearing,120);
  assert.equal(at(2).speed,0);
  near(at(3).speed,-.2); assert.equal(at(3).bearing,295);
  assert.equal(at(4.1),null);
  assert.equal(at(-1),null);
  assert.equal(currentAt({...data,stale:true},now),null);
  for (const v of ['','?',null,Infinity]) {
    assert.throws(()=>predictions({current_predictions:{cp:[{...cp[0],Velocity_Major:v},...cp.slice(1)]}},now,'primary'));
    assert.throws(()=>temperature(measured(v),now));
  }
  assert.throws(()=>predictions({error:{}},now));
  assert.throws(()=>temperature({error:{},...measured(3)},now));
});

test('sea smoke requires two current readings, cold air, a warm river, morning and light wind',()=>{
  const data={water:temperature(measured('11.3'),now),air:temperature(measured(-4),now)};
  assert.equal(seaSmoke(data,now,7,2),1);
  for (const d of [null,{water:data.water},{...data,air:data.water},{...data,status:'offline'}])
    assert.equal(seaSmoke(d,now,7,2),0);
  assert.equal(seaSmoke(data,now,14,0),0);
  assert.equal(seaSmoke(data,now,7,30),0);
  assert.equal(seaSmoke(data,now+46*minute,7,0),0);
});

function line(...points) {
  let text='', prev=[0,0];
  for (const p of points) {
    for (const i of [1,0]) {
      const delta=Math.round((p[i]-prev[i])*1e5);
      let n=(delta<<1)^(delta>>31);
      while (n>=32) { text+=String.fromCharCode(95+(n&31)); n>>>=5; }
      text+=String.fromCharCode(63+n);
    }
    prev=p;
  }
  return text;
}
test('outage points, clipping, holes, disjoint parts, restored and clustered records',()=>{
  const config={project:(lat,lon)=>[lon,lat],boundary:[[0,0],[10,0],[10,10],[0,10]]};
  const record=(geom,desc={})=>({geom,desc});
  const parse=(...file_data)=>outageTile({file_data},config);
  const point={p:line([2,3])};
  const cover=line([-1,-1],[11,-1],[11,11],[-1,11]);
  const hole=line([2,2],[6,2],[6,6],[2,6]);
  const island=line([3,3],[4,3],[4,4],[3,4]);
  const data=parse(record(point,{private:'omit'}),record({p:line([11,5])}),record(point,{status:'restored'}),
    record(point,{active:false}),record(point,{cluster:true}),record({a:[[cover,hole],[island]]}));
  assert.deepEqual(data.points,[[2,3]]);
  assert(data.clustered && !JSON.stringify(data).includes('omit'));
  const dark=p=>data.areas[0].filter(r=>inside(r,p)).length%2===1;
  assert(dark([1,1]) && !dark([5,5]) && dark([3.5,3.5]) && !dark([10.1,9]));
  assert.throws(()=>parse(record({p:'_'})));
  assert.deepEqual(outageTiles(skyFeeds.outages),['0320102332','0320102333']);
});

const summary={totals:[{total_outages:0}],date_generated:new Date(now).toISOString()};
const state={stormcenterDeploymentId:'a',data:{cluster_interval_generation_data:'cluster-data/{qkh}/g',interval_generation_data:'data/g'}};
const layer={layers:[{type:'CLUSTER_LAYER',id:'cluster-1'}]};
function powerResponse(path) {
  if (path.endsWith('/currentState')) return state;
  if (path.includes('/configuration/')) return layer;
  if (path.endsWith('/data.json')) return {summaryFileData:summary};
}
test('summary validates empty tiles, unchanged generation skips tiles, unresolved clusters stay unknown',async()=>{
  const watcher=clusteredOutages(skyFeeds.outages);
  assert.throws(()=>summaryTime({},now));
  assert.throws(()=>summaryTime({...summary,totals:[{total_outages:''}]},now));
  assert.equal(summaryTime({summaryFileData:summary},now),now);
  assert.throws(()=>summaryTime(summary,now+46*minute));
  const paths=[];
  const get=async url=>{
    const path=new URL(url).pathname;
    paths.push(path);
    const value=powerResponse(path);
    if (!value) throw Object.assign(Error(),{status:404});
    return {bytes:JSON.stringify(value)};
  };
  const first=await watcher.load(get,now);
  assert.deepEqual(first.points,[]);
  assert.equal(first.unknown,false);
  assert(paths.some(p=>p.includes('/233/g/public/cluster-1/0320102332.json')));
  paths.length=0;
  assert.equal((await watcher.load(get,now+minute,first)).received,0);
  assert.equal(paths.length,1);
  let calls=0;
  const partial=await watcher.load(async url=>{
    calls++;
    return {bytes:JSON.stringify(powerResponse(new URL(url).pathname) ??
      {file_data:[{desc:{cluster:true},geom:{p:line([0,0])}}]})};
  },now);
  assert(calls<=12 && partial.unknown && !partial.points.length);
});

test('independent feeds, atomic restore, reservations across restarts, expiry and recovery',async t=>{
  const root=pathToFileURL(await mkdtemp('var/test-sky-')+'/');
  t.after(()=>rm(root,{recursive:true,force:true}));
  const cache=new URL('cache/',root), dist=new URL('dist/',root);
  const read=async key=>JSON.parse(await readFile(new URL('__'+key+'.json',dist)));
  let time=now, fail=true, attempts=0, orbits=0, files=0;
  const request=async url=>{
    attempts++;
    const {hostname,pathname,searchParams}=new URL(url);
    if (hostname==='kubra.io') {
      const response=powerResponse(pathname);
      return response ? Response.json(response) : new Response('',{status:404});
    }
    if (hostname==='celestrak.org') return new Response(++orbits===1?tle:'unchanged');
    if (hostname==='files.airnowtech.org') {
      files++;
      if (fail) return new Response('',{status:429,headers:{'Retry-After':'2400'}});
      return new Response(csv.replace('19:00','20:00'));
    }
    if (hostname==='mesonet.agron.iastate.edu') return new Response(png(true));
    assert.equal(searchParams.get('time_zone'),'gmt');
    if (searchParams.get('product')==='currents_predictions') {
      assert.equal(searchParams.get('begin_date'),'20261231');
      assert.equal(searchParams.get('end_date'),'20270102');
      return Response.json(body);
    }
    if (searchParams.get('product')==='air_temperature' && fail) return Response.json({error:{}});
    return Response.json(measured('8.6'));
  };
  const watcher=()=>localSky({cache,dist,publish,request,clock:()=>time});
  const tick=watcher();
  await Promise.all([tick(),tick()]);
  assert.equal(orbits,1); assert.equal(files,1);
  const first=await read('radar');
  assert.equal(first.status,'live');
  assert.equal((await read('air')).status,'offline');
  assert.equal((await read('currents')).status,'partial');
  assert.equal((await read('currents')).station,skyFeeds.currents.station);
  assert.equal((await read('outages')).status,'live');
  assert.equal((await read('iss')).status,'live');
  const calls=attempts;
  await rm(dist,{recursive:true});
  const restarted=watcher();
  await restarted();
  assert.equal(attempts,calls);
  assert.deepEqual(await read('radar'),first);
  assert.equal((await readdir(dist)).filter(name=>name.endsWith('.json')).length,5);
  assert(!(await readdir(cache)).some(name=>name.endsWith('.tmp')));
  fail=false;
  time=now+31*minute;
  await restarted();
  assert.equal(files,1);
  assert.equal((await read('currents')).status,'live');
  time=now+41*minute;
  await restarted();
  assert.equal((await read('air')).aqi,152);
  assert.equal(orbits,1);
  time=now+120*minute;
  await watcher()();
  assert.equal(orbits,2);
  assert.equal((await read('iss')).status,'cached');
  assert.equal((await read('outages')).status,'offline');
  assert.equal((await read('currents')).status,'partial');
});

test('a failed gauge and a blocked output never hold the other snapshots or trigger early station retries',async t=>{
  const root=pathToFileURL(await mkdtemp('var/test-current-')+'/');
  t.after(()=>rm(root,{recursive:true,force:true}));
  const cache=new URL('cache/',root), dist=new URL('dist/',root);
  const read=async key=>JSON.parse(await readFile(new URL('__'+key+'.json',dist)));
  const calls=[];
  let time=now;
  const tick=localSky({cache,dist,clock:()=>time,
    publish(file,data) {
      if (file.pathname.endsWith('/__iss.json')) throw Error('write failed');
      return publish(file,data);
    },
    request:async url=>{
      const {hostname,pathname,searchParams}=new URL(url);
      if (hostname==='kubra.io') {
        const response=powerResponse(pathname);
        return response ? Response.json(response) : new Response('',{status:404});
      }
      if (hostname==='celestrak.org') return new Response(tle);
      if (hostname==='files.airnowtech.org') return new Response(csv);
      if (hostname==='mesonet.agron.iastate.edu') return new Response(png(true));
      const station=searchParams.get('station');
      if (station===skyFeeds.currents.gauge) return Response.json({error:{}});
      calls.push(station);
      return station===skyFeeds.currents.station ? new Response('',{status:503,headers:{'Retry-After':'7200'}}) :
        Response.json(body);
    }});
  await tick();
  assert.equal((await read('air')).status,'live');
  assert.equal((await read('radar')).status,'live');
  assert.equal((await read('currents')).status,'offline');
  time+=20000;
  await tick();
  await tick();
  assert.deepEqual(calls,[skyFeeds.currents.station,skyFeeds.currents.fallback]);
  const predictions=await read('currents');
  assert(predictions.predicted && predictions.station===skyFeeds.currents.fallback);
  assert.equal(predictions.status,'partial');
  assert.equal(predictions.water,undefined);
});
