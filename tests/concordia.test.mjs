import test from 'node:test';import assert from 'node:assert/strict';
import {Concordia,checkGestureContext} from '../adapters/zeta/concordia.mjs';
const A='w:human:1',B='w:human:2',C='w:human:3',config={worldId:'w',physicalScope:'m',offsetXZ:[0,0],toleranceM:.01};
const binding=(id,n)=>({humanId:id,actorId:'a'+n,bodyId:'b'+n});
const a=binding(A,1),b=binding(B,2),c=binding(C,3);
function frame(tick,revision,items){
 return {representation:{schema:1,worldId:'w',tick,organisms:items.map(([b,x])=>({id:b.humanId,kind:'human',body:{positionFrame:'natura-world',position:{x,z:0}}}))},physicalScope:'m',physicalTick:tick,observation:{schemaVersion:5,domain:'physical-world',revision,physicalTimeS:tick,actors:items.map(([b,x,p=x])=>({id:b.actorId,mechanicalBodyId:b.bodyId,positionM:[p,1,0]})),bodies:items.map(([b,x,p=x])=>({id:b.bodyId,fixed:false,positionM:[p,1,0]}))}};
}
test('native barriers track measured delta, distinguish divergent motion and never modify source',()=>{
 const s=new Concordia(config);s.sample(frame(0,7,[[a,0],[b,2]]),{add:[a,b]});
 const f=frame(1,8,[[a,1],[b,2,3]]),before=structuredClone(f),r=s.sample(f);
 assert.equal(r.rows[0].motion,'observed-displacement');assert.equal(r.rows[0].mechanicalDeltaM,1);assert.equal(r.rows[1].status,'divergent');assert.equal(r.rows[1].motion,'unavailable');assert.deepEqual(f,before);
 const next=frame(2,9,[[a,1],[b,2]]),u=Concordia.restore(s.checkpoint());assert.deepEqual(s.sample(next),u.sample(next));assert.deepEqual(s.checkpoint(),u.checkpoint());
});
test('retirement and new binding require explicit host lifecycle, no identity recycling or stale sample',()=>{
 const s=new Concordia(config);s.sample(frame(0,1,[[a,0],[b,2]]),{add:[a,b]});
 assert.throws(()=>s.sample(frame(1,2,[[a,0],[b,2]]),{retire:[B]}));
 const f=frame(1,2,[[a,0],[c,3]]);assert.throws(()=>s.sample(f,{retire:[B],add:[{...c,actorId:b.actorId}]}));assert.equal(s.checkpoint().last.tick,0);
 const r=s.sample(f,{retire:[B],add:[c]});assert.deepEqual(r.rows.map(x=>x.humanId),[A,C]);assert.throws(()=>s.sample(f));
 assert.throws(()=>s.sample(frame(2,2,[[a,1],[c,3]])));assert.equal(s.checkpoint().last.tick,1);
});
test('an accepted social request cannot authorize a target or physical operation',()=>{
 const s=new Concordia(config),f=frame(3,8,[[a,0],[b,2]]),r=s.sample(f,{add:[a,b]}),g={status:'accepted',responseTick:2,request:{tick:1,requester:A,recipient:B,operation:'grasp'}},cmd={kind:'constrain',actor:a.actorId,expectedRevision:8};
 assert.equal(checkGestureContext(r,g,cmd,f.observation).reason,'unbound-material-contribution');
 assert.equal(checkGestureContext(r,g,{...cmd,expectedRevision:7},f.observation).reason,'stale-revision');
 assert.equal(checkGestureContext(r,g,{...cmd,actor:'alien'},f.observation).reason,'participant-identity');
});
