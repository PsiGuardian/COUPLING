import test from 'node:test';import assert from 'node:assert/strict';
import {IntentioTransport} from '../adapters/zeta/intentio-transport.mjs';
import {ConstructioCoordinator,configurationTransport} from '../adapters/zeta/constructio.mjs';
const A='w:human:1',B='w:human:2',C='w:human:3',D='w:human:4';
const offer=(prefix,requester,recipient,tick)=>({id:prefix+':'+tick+':'+requester.split(':').at(-1)+':'+recipient.split(':').at(-1),requester,recipient,tick});
const event=(prefix,o,tick)=>({id:o.id+':offer',observer:o.recipient,subject:o.id,kind:prefix+'-offer',tick,signals:[]});
const mc={normalizeIntentio:o=>structuredClone(o),intentioEvent:(o,t)=>event('intentio',o,t)};
const gc={normalizeConfigurationOffer:o=>structuredClone(o),configurationOfferEvent:(o,t)=>event('configuratio',o,t)};
const make=()=>{const m=new IntentioTransport(mc),g=configurationTransport(gc);return new ConstructioCoordinator(m,g);};
function fixture(c,{dropReply=false}={}){
 let tick=0,memory=new Map();
 const sensor=c.sensor(({observer,tick})=>[A,B,C,D].filter(x=>x!==observer&&!(dropReply&&tick===2&&observer===C&&x===D)).map(subject=>({id:'presence:'+tick+':'+subject,observer,subject,tick,kind:'social-presence',signals:[{name:'performer-id',unit:'native-id',value:Number(subject.split(':').at(-1)),sigma:0}]})));
 const mat=offer('intentio',A,B,0),geo=offer('configuratio',C,D,0);
 const respond=(id,o,prefix)=>memory.get(id).rows.some(x=>x.kind===prefix+'-offer')?[{offer:o,status:'accepted',reason:null}]:[];
 const review=(observer,o)=>({id:o.id,observer,tick,status:'continue-hypothesis',reason:null,hypothesis:{observer,tick}});
 const s={capture(){memory=new Map([A,B,C,D].map(observer=>[observer,{rows:sensor({observer,tick})}]));},publicView:()=>({tick,individuals:[A,B,C,D].map(id=>({id}))}),privateHistory:id=>memory.get(id),intentioProposal:id=>tick===0&&id===A?{status:'proposed',offer:mat}:{status:'none'},intentioResponses:id=>respond(id,mat,'intentio'),intentioReview:review,configuratioProposal:id=>tick===0&&id===A?{status:'proposed',offer:offer('configuratio',A,C,0)}:tick===0&&id===C?{status:'proposed',offer:geo}:{status:'none'},configuratioResponses:id=>respond(id,geo,'configuratio'),configuratioReview:review};
 return {s,step:t=>{tick=t;},read:()=>[],geo};
}
test('distinct reservations, perceived mechanical acknowledgment, deterministic checkpoint and no review before active',()=>{
 const c=make(),f=fixture(c);const a=c.round(f.s,f.read);assert.deepEqual(a.reserved,[C,D]);assert.equal(a.material.changed.length,1);assert.equal(a.mechanical.changed.length,1);assert.equal(c.review(f.s,f.geo.id),null);
 f.step(1);c.round(f.s,f.read);assert.equal(c.review(f.s,f.geo.id),null);
 const u=ConstructioCoordinator.restore(c.checkpoint(),1,mc,gc),g=fixture(u);f.step(2);g.step(2);assert.deepEqual(c.round(f.s,f.read),u.round(g.s,g.read));assert.deepEqual(c.checkpoint(),u.checkpoint());assert.equal(c.review(f.s,f.geo.id).hypotheses.length,2);
});
test('unperceived mechanical reply expires, never grants review',()=>{
 const c=make(),f=fixture(c,{dropReply:true});c.round(f.s,f.read);f.step(1);c.round(f.s,f.read);f.step(2);c.round(f.s,f.read);assert.equal(c.review(f.s,f.geo.id),null);assert.deepEqual(c.reservations(),[]);
});

test('configuration namespace permits geometry observations but rejects forged protocol events',()=>{
 const c=make();
 const base=kind=>()=>[{id:'surface',observer:A,tick:0,subject:'body',kind,signals:[]}];
 assert.equal(c.sensor(base('configuratio-surface'))({observer:A,tick:0})[0].kind,'configuratio-surface');
 assert.throws(()=>c.sensor(base('configuratio-offer'))({observer:A,tick:0}));
 assert.throws(()=>c.sensor(base('configuratio-reply:accepted'))({observer:A,tick:0}));
});

test('cleanup holds exclude new material and mechanical offers without interrupting an existing mechanical review',()=>{
 const c=make(),f=fixture(c);
 const r=c.round(f.s,f.read,{held:[C]});assert.deepEqual(r.reserved,[C]);assert.equal(r.mechanical.changed.length,0);assert.equal(r.material.changed.length,1);
 const u=make(),v=fixture(u);u.round(v.s,v.read);v.step(1);u.round(v.s,v.read,{held:[C]});v.step(2);u.round(v.s,v.read,{held:[C]});
 assert.ok(u.review(v.s,v.geo.id));assert.deepEqual(u.reservations(),[C,D]);
});
