import test from 'node:test';import assert from 'node:assert/strict';
import {sampleBiologicalRegistry} from '../adapters/zeta/biological-registry.mjs';
const a='w:human:1',b='w:human:2';
const founder=id=>({eventId:id+':founder:0',organismId:id,kind:'human',species:'human',type:'founder',tick:0,parents:[],sex:'female'});
const death={eventId:a+':death:2',organismId:a,kind:'human',species:'human',type:'death',tick:2};
const row=id=>({id,kind:'human',species:'human',bornTick:0,parents:[],sex:'female'});
const view={schema:1,worldId:'w',tick:2,organisms:[row(b)]};
const history={schema:1,worldId:'w',tick:2,afterTick:-1,capabilities:{humanLineage:true,animalLineage:false},events:[founder(a),founder(b),death]};
test('native death required for retirement; full ledger agrees with live identities',()=>{
 let calls=0;const cp={worldId:'w',active:[{organismId:a}],retired:[]};
 const r={checkpoint:()=>cp,sample:(_,x)=>{calls++;return x;}};
 assert.throws(()=>sampleBiologicalRegistry(r,{representation:view},{...history,events:history.events.slice(0,2)},{retire:[a]}));
 assert.throws(()=>sampleBiologicalRegistry(r,{representation:view},history));
 assert.throws(()=>sampleBiologicalRegistry(r,{representation:view},{...history,afterTick:0},{retire:[a]}));
 assert.equal(calls,0);
 assert.deepEqual(sampleBiologicalRegistry(r,{representation:view},history,{retire:[a],add:[{organismId:b}]}),{retire:[a],add:[{organismId:b}]});
 assert.equal(calls,1);
});
