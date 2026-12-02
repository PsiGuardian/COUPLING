import test from 'node:test';import assert from 'node:assert/strict';import {directionalRequest,directionalFeedback,resourceProximity} from '../adapters/zeta/gubernatio.mjs';
const id='w:human:1',binding={organismId:id,actorId:'a',bodyId:'b'},intent={id:id+':locomotion:2',organismId:id,tick:2,kind:'human',frame:'natura-world',from:{x:1,z:0},target:{x:3,z:0}};
const observation={domain:'physical-world',schemaVersion:5,sourceVersion:5,revision:4,physicalTimeS:0,actors:[{id:'a',mechanicalBodyId:'b',positionM:[1,1,0],reachM:1}],bodies:[{id:'b',fixed:false,positionM:[1,1,0]}],slots:[{id:'stock',positionM:[1.5,1,0]}]};
const input={intent,binding,observation,scope:'p',offsetM:[0,0,0],calibrated:true,tick:2};
test('direction is a proposal, arrival radius requests hold rather than claiming physical stop',()=>{
 const r=directionalRequest(input);assert.deepEqual(r.directionWorld,[1,0,0]);assert.equal(r.request,'direction-request');assert.equal(r.nativeAdmission,'unobserved');
 const q=directionalRequest({...input,intent:{...intent,target:{x:1.05,z:0}}});assert.equal(q.request,'hold-request');assert.deepEqual(q.directionWorld,[0,0,0]);
 assert.throws(()=>directionalRequest({...input,calibrated:false}));assert.throws(()=>directionalRequest({...input,intent:{...intent,from:{x:1.2,z:0}}}));
});
test('native advance reports approach, lateral movement, regression and proximity without false admission',()=>{
 const r=directionalRequest(input),command={id:'go',kind:'advance',expectedRevision:4};
 const feedback=(x,z)=>{const a=structuredClone(observation);a.revision++;a.physicalTimeS=.01;a.bodies[0].positionM=[x,1,z];return directionalFeedback(r,observation,{status:'committed',observation:a,projection:{scope:'p',revision:5},receipt:{id:'go',kind:'advance',revision:5}},command);};
 assert.equal(feedback(2,0).status,'approaching');assert.equal(feedback(0,0).status,'regressing');assert.equal(feedback(1,0).status,'stationary');assert.equal(feedback(2,Math.sqrt(3)).status,'lateral');
 const close=feedback(2.95,0);assert.equal(close.status,'inside-radius');assert.equal(close.physicalStopConfirmed,false);assert.equal(close.nativeAdmission,'unobserved');
});
test('native reach is not a consumption authorization',()=>{
 const site={id:'water-1',kind:'water'},association={scope:'p',revision:4,siteId:site.id,kind:'water',slotId:'stock'},i={observation,binding,site,association,scope:'p',revision:4};
 const r=resourceProximity(i);assert.equal(r.status,'within-reach-candidate');assert.equal(r.consumptionAuthorized,false);assert.throws(()=>resourceProximity({...i,revision:5}));assert.throws(()=>resourceProximity({...i,association:{...association,kind:'food'}}));
 const o=structuredClone(observation);o.slots[0].positionM=[4,1,0];assert.equal(resourceProximity({...i,observation:o}).status,'out-of-reach');
});
