import test from 'node:test';import assert from 'node:assert/strict';
import {configurationAdvance,configurationContact} from '../adapters/zeta/configuratio-mechanics.mjs';
const actor=(id,body)=>({id,mechanicalBodyId:body,segmentBodyIds:[],activeGripIds:['grip-'+id],maxForceN:100,maxTorqueNm:20,workRemainingUJ:1000});
const obs={domain:'physical-world',schemaVersion:5,revision:2,actors:[actor('a','hand-a'),actor('b','hand-b')],bodies:[{id:'hand-a',fixed:false},{id:'hand-b',fixed:false},{id:'object',fixed:false},{id:'ref',fixed:false}],grips:[{id:'grip-a',a:'hand-a',b:'object',status:'active'},{id:'grip-b',a:'hand-b',b:'object',status:'active'}],contacts:{status:'available',points:[]}};
const participant=(id,n)=>({admitted:true,physicalRevision:2,binding:{humanId:'w:human:'+n,actorId:id,bodyId:'hand-'+id},hypothesis:{observer:'w:human:'+n,tick:4,body:'object',reference:'ref',movingFace:'top',referenceFace:'bottom',manipulator:'hand-'+id,translationM:[0,.1,0],angleRad:.2,axisWorld:[0,0,1]},effort:{status:'proposed',forceFraction:[0,.02,0],torqueFraction:[0,0,.03]}});
const ps=[participant('a',1),participant('b',2)],options={tick:4,id:'advance',durationS:.01,substeps:4,iterations:48};
test('maps concordant local efforts only to bound actors, preserves native revision, refuses stale or conflicting choices',()=>{
 const r=configurationAdvance(obs,ps,options);assert.equal(r.expectedRevision,2);assert.deepEqual(r.wrenches,[{actor:'a',forceN:[0,2,0],torqueNm:[0,0,.6]},{actor:'b',forceN:[0,2,0],torqueNm:[0,0,.6]}]);
 for(const change of [p=>p.physicalRevision=1,p=>p.hypothesis.referenceFace='other',p=>p.effort.forceFraction=[0,.2,0],p=>p.admitted=false,p=>p.effort.torqueFraction=[0,0,-.02]]){const q=structuredClone(ps);change(q[1]);assert.throws(()=>configurationAdvance(obs,q,options));}
 const lost=structuredClone(obs);lost.grips[0].status='released';assert.equal(configurationAdvance(lost,ps,options),null);
 const stop=structuredClone(ps);stop[1].effort.status='stop';assert.equal(configurationAdvance(obs,stop,options),null);
});
test('contact candidate requires at least three distinct native points, never an inferred bond',()=>{
 assert.equal(configurationContact(obs,'object','ref').status,'insufficient-contact');
 const n=structuredClone(obs);n.contacts.points=[[0,0,0],[1,0,0],[0,0,1]].map(pointM=>({a:'ref',b:'object',pointM,normalAtoB:[0,-1,0]}));assert.deepEqual(configurationContact(n,'object','ref'),{status:'face-candidate',points:3});
 n.contacts.points[2]=n.contacts.points[0];assert.equal(configurationContact(n,'object','ref').status,'insufficient-contact');
 assert.equal(configurationContact({...n,contacts:{status:'not-requested'}},'object','ref').status,'unobserved');
});
