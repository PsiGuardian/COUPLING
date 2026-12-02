import test from 'node:test';import assert from 'node:assert/strict';import {materialLocomotionBatch} from '../adapters/zeta/motus.mjs';
const id='w:human:1',before={schemaVersion:5,sourceVersion:5,domain:'physical-world',revision:4,physicalTimeS:0,actors:[{id:'actor',mechanicalBodyId:'root',workRemainingUJ:100,locomotion:{tick:0,mode:'walking',phase:'support',completedSteps:0}}],bodies:[{id:'root',fixed:false,positionM:[0,1,0]}]};
const after=structuredClone(before);after.revision=5;after.physicalTimeS=.01;after.actors[0].workRemainingUJ=97;after.actors[0].locomotion.tick=1;after.bodies[0].positionM[0]=.01;
const input={representation:{schema:1,worldId:'w',tick:1,organisms:[{id,kind:'human'}]},locomotion:{version:1,worldId:'w',scope:'p',tick:0,revision:4,intents:[{id:id+':locomotion:1',organismId:id}]},observation:after,previous:before,command:{id:'advance',kind:'advance',expectedRevision:4},transition:{status:'committed',observation:after,projection:{scope:'p',revision:5},receipt:{id:'advance',kind:'advance',revision:5,result:{locomotion:[{actorId:'actor',mode:'walking',phase:'support',completedSteps:0,workUJ:3}]}}},bindings:[{organismId:id,actorId:'actor',bodyId:'root'}],scope:'p',offsetM:[2,0,3],calibrated:true,barrier:1};
test('controller receipt is not a cognitive destination admission; actual work and root pose separate',()=>{
 const r=materialLocomotionBatch(input);assert.deepEqual(r.batch.rows[0].position,{x:2.01,z:3});assert.equal(r.batch.rows[0].command.status,'unobserved');assert.equal(r.mechanical[0].actorDebitUJ,3);assert.equal(r.mechanical[0].controllerSample.workUJ,3);assert.equal(r.mechanical[0].displacementM,.01);
 for(const change of [x=>x.barrier=0,x=>x.transition.receipt.result.locomotion[0].workUJ=4,x=>x.bindings[0].bodyId='other',x=>x.transition.status='retry',x=>x.transition.receipt.id='other',x=>x.previous.revision=3]){const x=structuredClone(input);change(x);assert.throws(()=>materialLocomotionBatch(x));}
});

test('native metabolic charge and motor debit are distinct in MOTUS',()=>{
 const x=structuredClone(input),before=x.previous,after=x.observation,receipt=x.transition.receipt.result;
 const e={actorId:'actor',vitalRateUJPerS:200,dueUJ:0,vitalSpentUJ:0,unmetUJ:0,actuationSpentUJ:0},f={...e,dueUJ:2,vitalSpentUJ:2,actuationSpentUJ:3};
 before.actors[0].metabolism={energy:e};after.actors[0].metabolism={energy:f};after.actors[0].workRemainingUJ=95;
 receipt.metabolism=[{actorId:'actor',physicalTimeS:.01,requestedVitalUJ:2,vitalWorkUJ:2,unmetVitalUJ:0,actuationWorkUJ:3,remainingWorkUJ:95,ledger:f}];
 x.transition.observation=after;
 const r=materialLocomotionBatch(x);assert.equal(r.mechanical[0].actorDebitUJ,5);assert.equal(r.mechanical[0].actuationDebitUJ,3);assert.equal(r.mechanical[0].vitalDebitUJ,2);
 receipt.metabolism[0].vitalWorkUJ=3;assert.throws(()=>materialLocomotionBatch(x));
});
