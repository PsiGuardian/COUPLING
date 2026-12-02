import test from 'node:test';import assert from 'node:assert/strict';
import {CooperatioTransport} from '../adapters/zeta/cooperatio-transport.mjs';
const A='w:human:1',B='w:human:2',C='w:human:3';
const req={id:'societas:0:1:2:move',requester:A,recipient:B,operation:'move',tick:0};
const presence=(observer,other,tick)=>({id:'present:'+other+':'+tick,observer,subject:other,kind:'social-presence',tick,signals:[{name:'performer-id',unit:'native-id',value:Number(other.split(':').at(-1)),sigma:0}]});
function fixture(t,{visible=true,consent=true}={}){
 let tick=0,live=[A,B],mem=new Map();
 const base=({observer,tick})=>visible&&[A,B].includes(observer)?[presence(observer,observer===A?B:A,tick)]:[];
 let sensor=t.sensor(base);
 const s={capture(){mem=new Map(live.map(observer=>[observer,sensor({observer,tick})]));},publicView:()=>({tick,individuals:live.map(id=>({id}))}),cooperationProposal:observer=>observer===A&&tick===0?{status:'proposed',request:req}:{status:'no-local-complement'},cooperationResponses:observer=>(mem.get(observer)??[]).filter(r=>r.kind==='cooperation-request:move').map(()=>({request:req,status:consent?'accepted':'declined',reason:consent?null:'vital'}))};
 return {s,step:n=>{tick=n},setLive:x=>{live=x},sensor,read:()=>[],seen:observer=>mem.get(observer)};
}
test('transport delivers only on next tick, returns native consent, and participant can revoke',()=>{
 const t=new CooperatioTransport(),f=fixture(t);assert.equal(t.round(f.s,f.read).changed[0].status,'offered');
 assert.equal(f.sensor({observer:B,tick:0}).length,1);assert.equal(f.sensor({observer:C,tick:1}).length,0);
 f.step(1);assert.equal(t.round(f.s,f.read).changed[0].status,'accepted');
 f.step(2);f.s.capture();assert.ok(f.seen(A).some(x=>x.kind==='cooperation-response:accepted'));
 assert.equal(t.withdraw(req.id,C,2),false);assert.equal(t.withdraw(req.id,A,2),true);assert.equal(t.withdraw(req.id,A,2),false);
 assert.equal(t.checkpoint().rows[0].status,'withdrawn');assert.deepEqual(CooperatioTransport.restore(t.checkpoint(),2).checkpoint(),t.checkpoint());
});
test('missed perception is not refusal; participant absence and expiry do not create physical effects',()=>{
 const t=new CooperatioTransport(),f=fixture(t,{visible:false});t.round(f.s,f.read);f.step(1);assert.equal(t.round(f.s,f.read).changed[0].reason,'delivery-window');
 const u=new CooperatioTransport(),g=fixture(u);u.round(g.s,g.read);g.setLive([A]);g.step(1);assert.equal(u.round(g.s,g.read).changed[0].reason,'participant-absent');
 const v=new CooperatioTransport(),k=fixture(v,{consent:false});v.round(k.s,k.read);k.step(1);assert.equal(v.round(k.s,k.read).changed[0].reason,'vital');
});
test('checkpoint continuation, duplicate barrier rejection and reserved sensor channel',()=>{
 const t=new CooperatioTransport(),f=fixture(t);t.round(f.s,f.read);assert.throws(()=>t.round(f.s,f.read));
 const cp=t.checkpoint(),r=CooperatioTransport.restore(cp,0),g=fixture(r);f.step(1);g.step(1);assert.deepEqual(t.round(f.s,f.read),r.round(g.s,g.read));assert.deepEqual(t.checkpoint(),r.checkpoint());
 const forged=t.sensor(({observer,tick})=>[{id:'fake',observer,tick,subject:req.id,kind:'cooperation-request:move',signals:[]}]);assert.throws(()=>forged({observer:B,tick:1}));
 assert.throws(()=>CooperatioTransport.restore({...cp,rows:[...cp.rows,...cp.rows]},0));assert.equal(t.checkpointPort().validate(t.checkpoint(),0),false);
});
