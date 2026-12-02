import test from 'node:test';import assert from 'node:assert/strict';
import {IntentioTransport} from '../adapters/zeta/intentio-transport.mjs';
const A='w:human:1',B='w:human:2',offer={id:'intentio:0:1:2',requester:A,recipient:B,tick:0,first:{operation:'a'},second:{operation:'b'}};
const codec={normalizeIntentio:o=>structuredClone(o),intentioEvent:(o,tick)=>({id:o.id+':offer',observer:o.recipient,subject:o.id,kind:'intentio-offer',tick,signals:[]})};
function fixture(t,{visible=true,dropReply=false}={}){
 let tick=0,mode='continue-hypothesis',memory=new Map();
 const sensor=t.sensor(({observer,tick})=>visible&&!(dropReply&&tick===2&&observer===A)?[{id:'presence:'+tick,observer,tick,subject:observer===A?B:A,kind:'social-presence',signals:[{name:'performer-id',unit:'native-id',value:observer===A?2:1,sigma:0}]}]:[]);
 const s={capture(){memory=new Map([A,B].map(observer=>[observer,{rows:sensor({observer,tick})}]));},publicView:()=>({tick,individuals:[{id:A},{id:B}]}),privateHistory:id=>memory.get(id),intentioProposal:id=>tick===0&&id===A?{status:'proposed',offer}:{status:'no-local-composition'},intentioResponses:id=>memory.get(id).rows.some(x=>x.kind==='intentio-offer')?[{offer,status:'accepted',reason:null}]:[],intentioReview:(observer,o)=>({id:o.id,observer,tick,status:mode,reason:mode==='continue-hypothesis'?null:'local-context'})};
 return {s,step:t=>{tick=t;},mode:m=>{mode=m;},read:()=>[],sensor};
}
test('offer, native response, observed acknowledgment, bilateral review and withdrawal',()=>{
 const t=new IntentioTransport(codec),f=fixture(t);
 assert.equal(t.round(f.s,f.read).changed[0].status,'offered');f.step(1);assert.equal(t.round(f.s,f.read).changed[0].status,'accepted');
 const u=IntentioTransport.restore(t.checkpoint(),1,codec),g=fixture(u);f.step(2);g.step(2);assert.deepEqual(t.round(f.s,f.read),u.round(g.s,g.read));assert.equal(t.checkpoint().rows[0].status,'active');
 f.step(3);f.mode('suspend');assert.equal(t.round(f.s,f.read).changed[0].status,'suspended');
 f.step(4);f.mode('withdraw');assert.equal(t.round(f.s,f.read).changed[0].status,'withdrawn');assert.throws(()=>t.round(f.s,f.read));
});
test('no delivery or acknowledgment does not become an active agreement',()=>{
 for(const config of [{visible:false},{dropReply:true}]){
  const t=new IntentioTransport(codec),f=fixture(t,config);t.round(f.s,f.read);f.step(1);t.round(f.s,f.read);f.step(2);t.round(f.s,f.read);assert.equal(t.checkpoint().rows[0].status,'expired');
 }
 const t=new IntentioTransport(codec);assert.throws(()=>t.sensor(()=>[{kind:'intentio-offer',subject:'x',id:'x'}])({observer:A,tick:0}));
});
