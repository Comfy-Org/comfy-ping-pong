// A separate browser context can serve a staged build from disk. Only this
// page sees the test snapshots. The existing preview stays on its own assets.
import assert from 'node:assert/strict';
import { mkdir,readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { launch, URL } from './env.mjs';
import { norfolkRoutes } from '../src/cities/norfolk/Traffic.js';
import { currentTile,lifetime } from '../src/cities/shared/LiveTrafficData.js';

const shots='var/norfolk-queue/shots';
await mkdir(shots,{recursive:true});
const browser=await launch();
try {
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.name));
  page.on('console',m=>{ if(m.type()==='error') errors.push('console error'); });
  const build=process.env.TRAFFIC_BUILD;
  if (build) await page.route('**/*',route=>{
    const url=new globalThis.URL(route.request().url());
    if (url.origin!==new globalThis.URL(URL).origin) return route.abort();
    const path=url.pathname;
    if (path==='/' || /^\/assets\/[\w.-]+$/.test(path)) return route.fulfill({path:join(build,path==='/'?'index.html':path)});
    return route.continue();
  });
  await page.route(/.*tomtom\.com.*/i,route=>{errors.push('browser upstream');return route.abort();});
  let time=Date.now(), mode='free';
  const live=await readFile('dist/__traffic.json','utf8').then(JSON.parse).catch(()=>null);
  const useLive = live?.status==='live' && live.tiles.every(t=>currentTile(t,time)) &&
    live.tiles.some(t=>t.segments.length) && process.env.TRAFFIC_LIVE==='1';
  if (!useLive) time=Date.parse('2027-01-02T17:00Z');
  await page.clock.setFixedTime(new Date(time));
  await page.route('**/__traffic.json',route=>{
    if (mode==='free' && useLive) return route.fulfill({json:live});
    const segments=norfolkRoutes.flatMap(({points},side)=>points.slice(1).map((p,i)=>{
      const closed=mode==='closure' && side===0 && p[1]<-45 && p[1]>-128;
      const ratio=closed ? 0 : mode==='free' ? .98 : mode==='congested' ? .14 : .7;
      return {line:[...points[i],...p],coverage:'one_side',closed,ratio,confidence:null};
    }));
    const tiles=[{fetchedAt:time,expiresAt:time+lifetime,segments}];
    return route.fulfill({json:{version:1,city:'norfolk',status:mode==='offline'?'unavailable':'live',
      tiles:mode==='offline'?[null]:tiles}});
  });
  await page.goto(URL+'?city=norfolk&npcs=0');
  await page.click('[data-a=ai]');
  await page.waitForFunction(()=>window.game && !game.curtain && game.explore?.active &&
    !game.explore.cinematic && game.explore.lobby.traffic?.flow,null,{timeout:120000});
  await page.evaluate(async()=>{
    const street=game.explore.lobby;
    await street.photo({from:[157,9,-8],to:[103,1,-113],fov:45,span:220});
    street.traffic.setEnabled(true);
  });
  for (mode of ['free','congested','closure','offline']) {
    if (mode!=='free') {
      const polled=page.waitForResponse(r=>r.url().endsWith('__traffic.json'));
      time+=mode==='congested'&&useLive?16*3600000:600000;
      await page.clock.setFixedTime(new Date(time));
      await polled;
    }
    await page.waitForFunction(mode=>{
      const first=game.explore.lobby.traffic.routes[0].flow;
      return mode==='free'?first.target===2 : mode==='congested'?first.target>=7 :
        mode==='closure'?first.profile.closures.length>0 : first.target===5&&!first.profile.closures.length;
    },mode,{timeout:15000});
    const result=await page.evaluate(async mode=>{
      const street=game.explore.lobby, traffic=street.traffic;
      await street.environment.poll();
      street.environment.update(3600);
      for(let i=0;i<135;i++)traffic.update(.1,{signals:street.trafficSignals});
      const board=street.group.getObjectByName('Road barriers');
      const {lane,flow}=traffic.routes[0];
      const at=flow.profile.closures[0]?.gate;
      const gate=at!=null?lane.at(at,{}):null;
      // Frame a real occupied section without moving or adding any cars.
      const positions=traffic.routes[0].queue.map(c=>c.s);
      const nearby=s=>positions.filter(t=>t>=s && t<s+87).length;
      const start=positions.filter(s=>s>18 && s<lane.length-45).sort((a,b)=>nearby(b)-nearby(a))[0] ?? 200;
      const eye=lane.at(start-16,{}), aim=lane.at(start+28,{});
      let shot={from:[eye.x+1,5.8,eye.z],to:[aim.x,0,aim.z],fov:48};
      if (gate) shot={from:[gate.x+5,2.1,gate.z+12],to:[gate.x,0,gate.z-2],fov:47};
      await street.photo({...shot,span:220});
      traffic.setEnabled(true);
      await street.chunks.preload(game.camera.position);
      return {count:traffic.vehicles.length,board:!!board,cap:flow.cap,
        speed:traffic.vehicles.reduce((s,c)=>s+c.speed,0)/traffic.vehicles.length};
    },mode);
    await page.waitForTimeout(350);
    console.log(mode,mode==='free'&&useLive?'live':'fixture',result);
    assert.equal(result.board,mode==='closure');
    if (mode!=='closure') assert.equal(result.count,mode==='free'?4:mode==='offline'?10:2*result.cap);
    await page.screenshot({path:shots+'/live-traffic-'+mode+'.jpg',quality:95});
  }
  assert.deepEqual(errors,[]);
} finally { await browser.close(); }
