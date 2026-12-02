import test from 'node:test';import assert from 'node:assert/strict';
import {ZetaGameBridge} from '../../../ZETA/src/game-bridge.js';
import {PerceptioSession} from '../../../ZETA/src/perceptio-session.mjs';
import {SubjectiveFeed,ProvenanceGraph} from '../../src/causalitas.mjs';
import {Temporis} from '../../src/temporis.mjs';
import {nativeTickPort} from '../../adapters/temporis/native-clock.mjs';
const world=()=>new ZetaGameBridge({worldId:'causal',config:{biology:'vita-v1',seed:27,width:3,height:3,initialPopulation:24,maxPopulation:80,maxTicks:2048}});
test('native perception consumes observer-local events; hidden provenance does not alter histories or decisions',()=>{
 const make=(secret)=>{const b=world(),feeds=new Map(),sensor=({observer,tick})=>{
  if(!feeds.has(observer))feeds.set(observer,new SubjectiveFeed(observer,m=>m.visible?{subject:'local:demo',kind:m.kind,signals:m.signals}:null));
  const measurements=tick<=1?[{visible:true,kind:tick?'witness-outcome:rest':'witness-action:rest',signals:[{name:'energy',unit:'native-vital-point',value:tick?60:50,sigma:0}],origin:secret?'psi':'ordinary'}]:[];
  if(secret)measurements.unshift({visible:false,origin:'psi',id:'secret-origin'});
  return feeds.get(observer).sample(tick,measurements);
 };
 return new PerceptioSession(b,sensor);};
 const a=make(false),b=make(true);
 for(let i=0;i<3;i++){a.stepExperimental({predictive:true});b.stepExperimental({predictive:true});}
 assert.deepEqual(a.checkpoint(),b.checkpoint());assert.equal(JSON.stringify(b.checkpoint()).includes('secret-origin'),false);
});
test('native ZETA tick can be admitted to audit graph only at confirmed TEMPORIS rendezvous',async()=>{
 const b=world(),t=new Temporis({quantumNs:1,ports:[nativeTickPort({id:'zeta',period:2,order:0,readTick:()=>b.observe().tick,step:()=>b.step(1)})]});
 const g=new ProvenanceGraph('causal');await t.advanceTo(2);
 const r={id:'tick1',provider:'zeta',timeQuanta:2,nativeTick:b.observe().tick,kind:'observation',parents:[]};
 assert.equal(g.appendConfirmedBatch(t.snapshot(),[r])[0].nativeTick,1);
 assert.throws(()=>g.appendConfirmedBatch(t.snapshot(),[{...r,id:'future',nativeTick:2,timeQuanta:4}]));
});
