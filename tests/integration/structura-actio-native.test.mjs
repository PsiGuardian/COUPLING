import test from 'node:test';import assert from 'node:assert/strict';
import * as h from '../../../HYDROS/index.js';
import * as m from '../../../MORPHOS/src/index.js';
import {IntentioTransport} from '../../adapters/zeta/intentio-transport.mjs';
import {FabricatioDriver} from '../../adapters/zeta/fabricatio-driver.mjs';
import {normalizeIntentio,intentioEvent} from '../../../ZETA/src/intentio.mjs';
import {firstWitnessEvent} from '../../../ZETA/src/actio.mjs';
import {PerceptioSession} from '../../../ZETA/src/perceptio-session.mjs';
import {ZetaGameBridge} from '../../../ZETA/src/game-bridge.js';
import {UniversalRuntime} from '../../src/universalis.mjs';
import {persistentRef} from '../../src/contractus-registry.mjs';
import {connectPhysicalObservation} from '../../adapters/hydros/physical-observation.mjs';
import {CoupledPhysicalObservationWorld} from '../../src/physical-observation.mjs';
import {bondProvider} from '../../adapters/transactio/bond-provider.mjs';
import {closedMatterBalance} from '../../src/verificatio.mjs';
import {structuralTransition,structuralLossEvent} from '../../adapters/zeta/structural-observation.mjs';
const A='w:human:1',B='w:human:2',goal={metric:'active-links',unit:'link'},law={dryFactor:.1,peakFactor:.5,wetFactor:.2,peakSaturation:.5};
const first={operation:'bond',from:'a',to:'b',amount:1,unit:'link'},second={operation:'bond',from:'b',to:'c',amount:1,unit:'link'};
const sig=(name,unit,value)=>({name,unit,value,sigma:0});
test('STRUCTURA: two native voluntary bond contributions, local witness, conserved mixed deposit and MORPHOS projection',async()=>{
 const reg=new h.HydrosMaterials();for(const [id,density] of [['soil',2000],['water',1000],['rock',2000]])reg.registerSubstance({id,revision:1,properties:{density:{value:density,status:'estimated',source:'test'}},provenance:{kind:'test',source:'test'}});
 const registry=reg.snapshot();registry.entries=registry.entries.map(e=>e.id==='soil'?{...e,properties:{...e.properties,young:{value:2000,lower:2000,upper:2000,status:'estimated',source:'test'},ruptureStress:{value:1000,lower:1000,upper:1000,status:'estimated',source:'test'}}}:e);
 const z=[0,0,0],slot=(id,kind,positionM,grams,porosity=0)=>({id,kind,positionM,grams,porosity,areaM2:1,capacityM3:1}),body=id=>({id,velocityMps:z,angularMomentum:z,orientation:[1,0,0,0],shape:{kind:'box',halfM:[.05,.05,.05]},friction:.5,restitution:0}),actor=id=>({id,positionM:z,reachM:2,forceN:1000,gripN:2000,gripFriction:.5,torqueNm:100,workUJ:1e10});
 const initial=h.physicalWorldPort.create({matter:{registry,materials:['soil','water','rock'].map(id=>({ref:{id,revision:1},latentUJPerG:id==='water'?2000000000:null})),slots:[
 slot('soil','bed',[-1,0,0],[[10000,0,0],z,z],.5),slot('water','vessel',[-1,0,0],[z,[0,10000,0],z]),slot('mix','bulk',z,[z,z,z],.3),
 slot('ab','bulk',[0,.1,0],[z,z,z],.3),slot('bc','bulk',[0,.2,0],[z,z,z],.3),
 slot('a','bulk',[0,.05,0],[z,z,[2000,0,0]]),slot('b','bulk',[0,.15-1e-10,0],[z,z,[2000,0,0]]),slot('c','bulk',[0,.25-2e-10,0],[z,z,[2000,0,0]])],actors:[actor('demo'),actor('learner')],heatUJ:1e13,gravityMps2:0,handlingUJPerG:10,excavationUJPerG:100,compactionPa:100},bodies:['a','b','c'].map(body),supports:[]});
 const world=new CoupledPhysicalObservationWorld(connectPhysicalObservation(h,m),{scope:'w',state:initial});
 const prep=(id,operation)=>world.step({id,kind:'matter',expectedRevision:world.nativeState().revision,operation:{actor:'demo',...operation}});
 prep('soil-transfer',{kind:'excavate',from:'soil',to:'mix',constituent:0,phase:'solid',grams:1000});
 prep('water-transfer',{kind:'mix',from:'water',to:'mix',constituent:1,phase:'liquid',grams:500});
 for(const to of ['ab','bc'])prep('deposit-'+to,{kind:'transfer-mixture',from:'mix',to,grams:600});
 const codec={normalizeIntentio,intentioEvent},transport=new IntentioTransport(codec);
 const activeLink=a=>world.observe().observation.links.filter(l=>!l.broken&&[l.a,l.b].includes(a.from)&&[l.a,l.b].includes(a.to)).length;
 const count=id=>world.observe().observation.links.filter(l=>!l.broken&&(l.a===id||l.b===id)).length;
 const measure=({action})=>[sig('active-links','link',activeLink(action)),sig('amount','link',1)];
 const site=(observer,tick,a)=>{
  const obs=world.observe().observation,points=obs.contacts.points.filter(p=>[p.a,p.b].includes(a.from)&&[p.a,p.b].includes(a.to)),deposit=world.nativeState().matter.slots.find(s=>s.id===a.from+a.to);
  // Controlled axis-aligned cubes; compute the face area from the actual native manifold coordinates.
  if(points.length<3||!deposit||activeLink(a))return null;
  const xyz=points.map(p=>p.pointM),span=k=>Math.max(...xyz.map(p=>p[k]))-Math.min(...xyz.map(p=>p[k])),area=span(0)*span(2);
  if(area<.005)return null;
  return {id:'contact:'+tick+':'+a.from,observer,tick,subject:a.from,kind:'structural-contact',signals:[sig('to:'+a.to,'label',1),sig('deposit:'+deposit.id,'label',1),sig('candidate-area','m2',.005),sig('candidate-thickness','m',.001),sig('contact-area','m2',area),sig('contact-points','count',points.length),sig('deposit-present','boolean',Number(deposit.grams.flat().some(x=>x>0)))]};
 };
 let offer=null,firstCommitted=false;
 const readLocal=({observer})=>[A,B].includes(observer)?[{objective:goal,context:{operations:['bond'],sites:['a','b','c'].map(id=>({id,reachable:true,value:count(id),sigma:0,destination:id==='c',capacity:2}))}}]:null;
 function base({observer,tick}){
  if(![A,B].includes(observer))return [];
  const other=observer===A?B:A,rows=[{id:'presence:'+tick,observer,tick,subject:other,kind:'social-presence',signals:[sig('performer-id','native-id',observer===A?2:1)]},...['a','b','c'].map(subject=>({id:'pos:'+tick+':'+subject,observer,tick,subject,kind:'site-position:natura-world',signals:[sig('x','m',0),sig('z','m',0)]}))];
  for(const a of [first,second]){const r=site(observer,tick,a);if(r){rows.push(r,{id:'aff:'+tick+':'+a.from,observer,tick,subject:a.from,kind:'affordance:bond',signals:[sig('available-amount','link',1)]});}}
  if(tick<=3){const phase=tick%2===0?'action':'outcome',i=Math.floor(tick/2);
   for(const [a,mode,teacher] of observer===A?[[first,'self',1],[second,'witness',2]]:[[second,'self',2]]){
    const subject='lesson:'+a.from+':'+i;rows.push({id:subject+':'+phase,observer,subject,kind:mode+'-'+phase+':bond',tick,signals:[...measure({action:a}),sig('performer-id','native-id',teacher)]});
   }
  }
  if(offer&&observer===B&&tick===offer.tick+2)rows.push(firstWitnessEvent(offer,'before',tick,{value:activeLink(first),sigma:0}));
  if(offer&&observer===B&&tick===offer.tick+3&&firstCommitted)rows.push(firstWitnessEvent(offer,'after',tick,{value:activeLink(first),sigma:0}));
  return rows;
 }
 const s=new PerceptioSession(new ZetaGameBridge({worldId:'w',config:{biology:'vita-v1',seed:27,width:3,height:3,initialPopulation:24,maxPopulation:80,maxTicks:2048}}),transport.sensor(base),{limit:256});
 const tick=()=>s.publicView().tick,exists=r=>s.publicView().individuals.some(x=>x.id===r.key),binding=r=>r.key===A?'demo':r.key===B?'learner':null;
 const provider=bondProvider({provider:'hydros',world,currentTick:tick,actorBinding:binding,law});
 let journal={version:1,entries:[]};const runtime=await UniversalRuntime.open({scope:'w',readBarrier:tick,journalStore:{load:()=>structuredClone(journal),commit:x=>{journal=structuredClone(x);}},providers:[{id:'zeta',version:'1.27.0',offers:[],resolve:r=>exists(r)?r:null},{id:'hydros',version:'1.0.0',offers:[provider.offer],resolve:provider.resolve,execute:provider.execute,reconcile:provider.reconcile}]});
 const bind=(a,observer,linkId)=>({tick:tick(),actor:persistentRef('zeta','human',observer),target:persistentRef('hydros','body',a.from),capability:provider.offer,parameters:{expectedRevision:world.nativeState().revision,otherBody:a.to,materialSlot:a.from+a.to,linkId,areaM2:.005,thicknessM:.001}});
 for(let t=0;t<=3;t++){
  await runtime.advance(()=>s.capture());
  if(t%2===0){for(const [a,id] of [[first,A],[second,B]]){const linkId='lesson-'+t+'-'+a.from;assert.equal((await runtime.submit({...bind(a,id,linkId),id:linkId})).status,'confirmed');}}
  else{
   const i=Math.floor(t/2),episode=action=>({action,actionId:'lesson:'+action.from+':'+i+':action',outcomeId:'lesson:'+action.from+':'+i+':outcome'});
   await runtime.advance(()=>{s.learnInvention(A,goal,episode(first));s.learnDemonstration(A,goal,episode(second));s.learnInvention(B,goal,episode(second));});
   // Explicit controlled reset, not an autonomous teardown. Preserve all broken link records.
   for(const [a,id] of [[first,A],[second,B]])world.step({id:'reset-'+t+'-'+a.from,kind:'detach',expectedRevision:world.nativeState().revision,actor:binding({key:id}),linkId:'lesson-'+(t-1)+'-'+a.from});
  }
  if(t<3)await runtime.advance(()=>s.step(1));
 }
 // Capture at tick 4 after the training fixture has reset, so the candidate
 // sees current contact affordances, not the pre-reset tick 3 observation.
 await runtime.advance(()=>s.step(1));
 const proposed=await runtime.advance(()=>transport.round(s,readLocal));assert.equal(proposed.changed[0].status,'offered');offer=proposed.changed[0].offer;assert.deepEqual(offer.first,first);assert.deepEqual(offer.second,second);
 await runtime.advance(()=>s.step(1));assert.equal((await runtime.advance(()=>transport.round(s,readLocal))).changed[0].status,'accepted');
 await runtime.advance(()=>s.step(1));
 const driver=new FabricatioDriver(runtime,s,transport,{readLocal,bind:p=>bind(p.action,p.observer,'collective-'+p.action.from),measure});
 const a=await driver.cycle();assert.equal(a.decisions.find(x=>x.observer===B).status,'await-first-observation');assert.equal(a.dispatches.length,1);assert.equal(a.dispatches[0].status,'confirmed');assert.equal(activeLink(first),1);firstCommitted=true;
 const b=await driver.cycle();assert.equal(b.settlements.find(x=>x.observer===A).status,'observed-complete');assert.equal(b.dispatches.length,1);assert.equal(b.dispatches[0].status,'confirmed');assert.equal(activeLink(second),1);
 const c=await driver.cycle();assert.equal(c.settlements.find(x=>x.observer===B).status,'observed-complete');assert.equal(c.dispatches.length,0);
 const obs=world.observe(),assembly=obs.projection.assemblies.find(x=>x.bodyIds.length===3);assert.ok(assembly);assert.equal(assembly.rigidAssembly,false);assert.equal(obs.observation.links.filter(l=>!l.broken).length,2);
 assert.equal(closedMatterBalance(initial,world.nativeState()).conserved,true);assert.equal(journal.entries.length,6);
 const physical=world.nativeState(),cp=s.checkpoint();assert.deepEqual(h.physicalWorldPort.restore(h.physicalWorldPort.checkpoint(physical)),physical);
 assert.deepEqual(PerceptioSession.restore(cp,x=>ZetaGameBridge.restore(x),transport.sensor(base)).checkpoint(),cp);
 assert.deepEqual(new m.StructureScene('w',obs.observation).snapshot(),new m.StructureScene('w',h.physicalObservationPort.world(h.physicalWorldPort.restore(h.physicalWorldPort.checkpoint(physical)))).snapshot());
 // Controlled physical loss after the assembly, not an inferred fracture.
 const before=world.observe().observation;
 const detached=world.step({id:'qualification-detach',kind:'detach',expectedRevision:before.revision,actor:'demo',linkId:'collective-a'});
 const change=structuralTransition(before,detached);
 assert.equal(change.rows.find(x=>x.id==='collective-a').status,'lost');
 assert.equal(change.nativeFractureLossJ,null);
 assert.equal(detached.projection.assemblies.some(x=>x.bodyIds.length===3),false);
 const event=structuralLossEvent(change,{offer,linkId:'collective-a',observer:B,tick:tick(),admitted:true});
 assert.equal(event.kind,'structural-link-lost');
 assert.equal(closedMatterBalance(initial,world.nativeState()).conserved,true);
 console.log('STRUCTURA_NATIVE '+JSON.stringify({bodies:assembly.bodyIds,activeLinks:obs.observation.links.filter(l=>!l.broken).map(l=>({id:l.id,stiffnessNpm:l.stiffnessNpm,breakForceN:l.breakForceN})),revision:physical.revision,journalEntries:journal.entries.length}));
});
