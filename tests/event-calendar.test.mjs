import test from 'node:test';
import assert from 'node:assert/strict';
import {EventCalendar} from '../src/event-calendar.mjs';
import {loadCapability,manifest} from '../plugin.js';
test('absolute deadlines: replacement, cancellation, bounded dispatch, stable ties and restore',()=>{
 const c=new EventCalendar();assert.equal(c.nextDeadline(),Infinity);c.schedule('b',2.85);c.schedule('a',2.85);c.schedule('c',1);c.schedule('c',4);assert.equal(c.nextDeadline(),2.85);assert.equal(c.cancel('missing'),false);assert.deepEqual(c.takeDue(2.84),[]);assert.deepEqual(c.takeDue(2.85,1),[{id:'a',at:2.85}]);const d=EventCalendar.restore(JSON.parse(JSON.stringify(c.snapshot())));assert.deepEqual(d.takeDue(4),[{id:'b',at:2.85},{id:'c',at:4}]);assert.equal(d.nextDeadline(),Infinity);assert.throws(()=>c.schedule('x',NaN));assert.throws(()=>EventCalendar.restore({version:1,events:[{id:'a',at:1},{id:'a',at:2}]}));
});
test('randomized indexed queue matches sorted reference',()=>{
 let seed=427;const rand=()=>seed=(Math.imul(seed,1664525)+1013904223)>>>0;const c=new EventCalendar(),ref=new Map();const sorted=()=>[...ref].map(([id,at])=>({id,at})).sort((a,b)=>a.at-b.at||(a.id<b.id?-1:a.id>b.id?1:0));for(let i=0;i<20000;i++){const id='e'+rand()%1021,at=(rand()%10000)/4;if(i%5===0){assert.equal(c.cancel(id),ref.delete(id));}else{c.schedule(id,at);ref.set(id,at);}if(i%17===0){const expected=sorted().filter(r=>r.at<=at).slice(0,7);assert.deepEqual(c.takeDue(at,7),expected);for(const r of expected)ref.delete(r.id);assert.equal(c.nextDeadline(),sorted()[0]?.at??Infinity);}}assert.deepEqual(c.snapshot().events,sorted());
});
test('plugin exposes only dependency-free handle and resolves it consistently',async()=>{assert.equal(await loadCapability('event-calendar.EventCalendar'),EventCalendar);assert.equal(await loadCapability('event-calendar.EventCalendar'),EventCalendar);assert.ok(manifest.vendorFiles.includes('src/event-calendar.mjs'));for(const c of manifest.capabilities)assert.equal(typeof await loadCapability(c.id),'function');});
