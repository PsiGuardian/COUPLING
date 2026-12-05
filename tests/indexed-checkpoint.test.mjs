import test from 'node:test';
import assert from 'node:assert/strict';
import {IndexedCheckpointStore} from '../src/indexed-checkpoint.mjs';
import {utf8Length} from '../src/checkpoint-value.mjs';
import {loadCapability} from '../plugin.js';
// A deliberately small asynchronous request double, not a browser or IDB polyfill.
// Exercises adapter control flow, staged writes, errors and completion ordering.
function requestDouble(){
 const data=new Map(),stats={outstanding:0,maxOutstanding:0,failKey:null};
 const db={close(){},transaction(){
  const staged=new Map(data);let outstanding=0,ended=false;
  const tx={error:null,abort(){if(ended)throw Error('inactive');ended=true;queueMicrotask(()=>tx.onabort?.());},objectStore(){return {get:k=>request(()=>staged.get(k)),put:(v,k)=>request(()=>{if(k===stats.failKey)throw Error('injected write fault');staged.set(k,structuredClone(v));return k;})}}};
  function complete(){if(!ended&&!outstanding){ended=true;data.clear();for(const [k,v] of staged)data.set(k,v);tx.oncomplete?.();}}
  function request(fn){if(ended)throw Error('inactive');const r={};outstanding++;stats.outstanding++;stats.maxOutstanding=Math.max(stats.maxOutstanding,stats.outstanding);queueMicrotask(()=>{stats.outstanding--;outstanding--;if(ended)return;try{r.result=structuredClone(fn());r.onsuccess?.();}catch(e){r.error=e;tx.error=e;r.onerror?.();if(!ended)tx.abort();}complete();});return r;}
  queueMicrotask(complete);return tx;
 }};return {db,data,stats};
}
test('prepared key reads, coalesced writes, exact revision and request completion',async()=>{
 const {db,data,stats}=requestDouble(),s=new IndexedCheckpointStore(db);try{
 const a=await s.transactPrepared(['a'],t=>{assert.equal(t.get('a'),null);return ['a','b'];},t=>{t.get('a');for(let i=0;i<20;i++)t.put('a',i,{n:i});assert.equal(t.get('b'),null);return 9;});assert.deepEqual(a,{value:9,reads:2,writes:1,logicalWrites:20});assert.equal(data.get('a').revision,20);assert.equal(JSON.parse(data.get('a').value).n,19);
 const many=Array.from({length:400},(_,i)=>'cell:'+i);const r=await s.transact(many,t=>t.get(many.at(-1)));assert.equal(r.reads,400);assert.ok(stats.maxOutstanding<=128);assert.equal(await loadCapability('persistentia.IndexedCheckpointStore'),IndexedCheckpointStore);
 }finally{s.close();}
});
test('callback, caught storage fault, undeclared key, async callback and request error all abort',async()=>{
 const {db,data,stats}=requestDouble(),s=new IndexedCheckpointStore(db,{maxBytes:1024});try{
 await s.transact(['a'],t=>{t.get('a');t.put('a',0,1);});
 for(const body of [t=>{t.put('a',t.get('a').revision,2);throw Error('fault');},t=>{t.put('a',t.get('a').revision,2);try{t.get('undeclared');}catch{}},async t=>t.get('a'),t=>{t.get('b');t.put('b',0,'x'.repeat(1024));}]){
  await assert.rejects(s.transact(['a','b'],body));assert.equal(data.get('a').revision,1);assert.equal(data.has('b'),false);
 }
 stats.failKey='b';await assert.rejects(s.transact(['a','b'],t=>{t.put('a',t.get('a').revision,2);t.get('b');t.put('b',0,1);}),/injected write fault/);assert.equal(data.get('a').revision,1);assert.equal(data.has('b'),false);
 assert.equal(utf8Length('abc'),3);assert.equal(utf8Length('é😀'),6);
 }finally{s.close();}
});
