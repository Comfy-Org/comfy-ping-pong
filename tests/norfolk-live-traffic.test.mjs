import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp,rm,writeFile,chmod,mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { Group,PerspectiveCamera } from 'three';
import { credential } from '../scripts/shared/trafficCredential.mjs';
import { trafficConfig } from '../scripts/norfolk-traffic.mjs';
import { dataFlow,flowReading } from '../src/cities/shared/DataFlow.js';
import { norfolkFlow } from '../src/cities/norfolk/DataFlow.js';
import { sourceLine } from '../src/stream/LiveSources.js';
import { coordinateWorks } from '../src/cities/shared/TrafficWorks.js';
import { lifetime,sampleLane } from '../src/cities/shared/LiveTrafficData.js';
import { norfolkRoutes } from '../src/cities/norfolk/Traffic.js';
import { makeStreetTraffic } from '../src/cities/norfolk/HrtBuses.js';
import { Lane } from '../src/vehicles/Lane.js';
import { inside } from '../src/cities/shared/Clip.js';

test('the road meter keeps one expiring credit through concurrent roadwork without counting restores',()=>{
  let now=Date.UTC(2027,0,2);
  const meter=dataFlow(norfolkFlow,()=>now);
  const read=()=>flowReading(norfolkFlow,meter.snapshot(),null,now);
  meter.creditUntil('roads','traffic',now+lifetime);
  assert.equal(read().records,0);
  assert.equal(sourceLine(read().credits),'Live sources: ©TomTom');
  meter.record('roads',{bytes:521,records:12});
  now+=8*60000;
  meter.record('roads',{bytes:351,records:3});
  assert.equal(read().records,15);
  assert.equal(read().active,1);
  assert.equal(sourceLine(read().credits),'Live sources: ©TomTom');
  now+=7*60000;
  assert.equal(read().active,1);
  assert.equal(sourceLine(read().credits),'');
});

test('only an owner-private regular credential file can be read',async t=>{
  await mkdir('var',{recursive:true});
  const dir=await mkdtemp('var/credential-');
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const file=join(dir,'fixture');
  await writeFile(file,'VALUE=synthetic\n',{mode:0o600});
  assert.equal(await credential(file,/^VALUE=(\w+)/),'synthetic');
  await chmod(file,0o644);
  assert.equal(await credential(file,/^VALUE=(\w+)/),undefined);
});

test('opposite carriageways retain independent readings and city limits',()=>{
  assert.deepEqual(trafficConfig.tiles,[[13,2359,3192],[13,2359,3193],[13,2360,3192],[13,2360,3193]]);
  const segments=norfolkRoutes.flatMap((r,side)=>r.points.slice(1).map((p,i)=>({
    line:[...r.points[i],...p],coverage:side?'full':'one_side',ratio:side?.95:.4,closed:false,confidence:null,
  })));
  const lanes=norfolkRoutes.map(r=>new Lane(r));
  for (const [i,lane] of lanes.entries()) {
    const profile=sampleLane(lane,segments);
    assert(profile.cells.every(c=>Math.abs(c.speed-(i?1:.4))<1e-6));
    assert(norfolkRoutes[i].points.every(p=>inside(trafficConfig.boundary,p)));
  }
});

test('a second source can keep a lane closed, without a duplicate board or blocking a crossing',()=>{
  const lane=new Lane({points:[[0,0],[0,200]],closed:false});
  const config={boundary:[[-10,-5],[10,-5],[10,205],[-10,205]],crossings:[{pts:[[-10,80],[10,80]],width:4}]};
  const work={kind:'work',closed:true,x:3,z:80,heading:0};
  const profile=sampleLane(lane,[]);
  const update=sites=>coordinateWorks([{lane,flow:{profile}}],sites,config);
  const flow={start:70,end:110,gate:70};
  profile.closures.push(flow);
  assert.deepEqual(update([work]),[]);
  assert.deepEqual(update([]),[]);
  assert.deepEqual(profile.closures,[flow]);
  profile.closures=[];
  const [gate]=update([work]);
  assert.equal(gate.kind,'gate');
  assert(gate.z<77.5 && profile.closures[0].gate===gate.z);
  assert.equal(update([{...work,kind:'lane'}]).length,1);
  assert.equal(profile.closures.length,1);
  const crossing={...work,heading:Math.PI/2};
  assert.deepEqual(update([crossing]),[crossing]);
  assert.deepEqual(profile.closures,[]);
  assert.deepEqual(update([]),[]);
});

test('Norfolk pools only generic cars and releases the temporary barrier batch',async t=>{
  const camera=new PerspectiveCamera(), parent=new Group();
  const now=Date.now();
  const segments=norfolkRoutes.flatMap((route,side)=>route.points.slice(1).map((p,i)=>({
    line:[...route.points[i],...p],coverage:'one_side',closed:!side&&p[1]<-45&&p[1]>-128,
    confidence:null,ratio:.15,
  })));
  const requests=[];
  t.mock.method(globalThis,'fetch',async path=>{
    requests.push(path);
    if (!path.endsWith('__traffic.json')) return Response.json({});
    return Response.json({version:1,city:'norfolk',status:'live',tiles:[{segments,fetchedAt:now,expiresAt:now+lifetime}]});
  });
  const traffic=makeStreetTraffic(parent,norfolkRoutes,{camera,buses:{sample:()=>[],receive(){}}});
  traffic.update(.1);
  await new Promise(setImmediate);
  for(let i=0;i<150;i++)traffic.update(.1);
  assert(requests.includes('/__traffic.json') && requests.every(p=>p.startsWith('/__')));
  assert.equal(traffic.buses.size,0);
  const board=parent.getObjectByName('Road barriers');
  assert(board && board.isInstancedMesh);
  assert(traffic.routes[0].flow.profile.closures.length>0);
  assert.equal(traffic.routes[1].flow.profile.closures.length,0);
  assert(traffic.vehicles.length>10 && traffic.vehicles.length<=22);
  let released=false;
  board.addEventListener('dispose',()=>{released=true;});
  traffic.setEnabled(false);
  assert(!board.visible && traffic.vehicles.every(c=>!c.obj.visible));
  traffic.setEnabled(true);
  assert(board.visible);
  traffic.dispose();
  assert(released && !parent.children.length);
});
