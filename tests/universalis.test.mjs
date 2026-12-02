import test from 'node:test';import assert from 'node:assert/strict';
import {UniversalRuntime,submitHypothesis} from '../src/universalis.mjs';
import {persistentRef} from '../src/contractus-registry.mjs';
const cap={capability:'inspect',contractVersion:'1.0.0',unit:'g',frame:'world'};
const store=(s={version:1,entries:[]})=>({load:()=>structuredClone(s),commit:n=>{s=structuredClone(n);}});
function fixture(name='physics',journalStore=store()){
 let count=0,tick=1;
 const providers=[{id:'mind',version:'1.0.0',offers:[],resolve:r=>r},{id:name,version:'1.0.0',offers:[cap],resolve:r=>r,execute(i){assert.equal(this.id,name);count++;return {intentId:i.id,provider:name,tick:i.tick,status:'confirmed',receiptId:'r:'+i.id};}}];
 const checkpointPorts=[{id:'clock',version:'1.0.0',capture:()=>({tick,count}),validate:(s,b)=>s.tick===b&&Number.isSafeInteger(s.count),restore:s=>s}];
 const intent={id:'i',tick:1,actor:persistentRef('mind','agent','a'),target:persistentRef(name,'object','b'),capability:cap};
 return {options:{providers,journalStore,scope:'w',readBarrier:()=>tick,checkpointPorts},intent,count:()=>count};
}
test('compatible providers dispatch once and manifest is detached',async()=>{for(const name of ['physics','alternate']){const f=fixture(name),r=await UniversalRuntime.open(f.options);assert.equal(r.negotiate(cap).descriptor.provider,name);const m=r.manifest();m.providers[0].id='changed';assert.equal(r.manifest().providers[0].id,'mind');assert.equal((await r.submit(f.intent)).status,'confirmed');assert.equal((await r.submit(f.intent)).status,'confirmed');assert.equal(f.count(),1);assert.equal((await r.submit({...f.intent,id:'bad',capability:{...cap,unit:'m'}})).status,'refused');assert.equal(f.count(),1);}});
test('archive stages isolated state and journal, not a new dispatch',async()=>{const f=fixture(),r=await UniversalRuntime.open(f.options);await r.submit(f.intent);const b=await r.capture(),staged=r.stageArchive(b).instances;assert.equal(staged.get('clock').count,1);const g=fixture('physics',store(staged.get('universal-journal'))),restored=await UniversalRuntime.open(g.options);assert.equal((await restored.submit(g.intent)).status,'confirmed');assert.equal(g.count(),0);const other=fixture('alternate'),v=await UniversalRuntime.open(other.options);assert.throws(()=>v.stageArchive(b));});
test('hypothesis requires explicit binding and result is not knowledge',async()=>{const f=fixture(),r=await UniversalRuntime.open(f.options);const p={status:'hypothesis-only',steps:[{operation:'inspect',from:'a',to:'b'}]};assert.equal((await submitHypothesis(r,p,{bind:()=>f.intent})).status,'confirmed');assert.equal(p.status,'hypothesis-only');await assert.rejects(submitHypothesis(r,{...p,status:'confirmed'},{bind:()=>f.intent}));});
