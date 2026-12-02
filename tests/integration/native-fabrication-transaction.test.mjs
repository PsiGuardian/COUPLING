import test from 'node:test';import assert from 'node:assert/strict';
import {mkdtemp,rm,writeFile,unlink} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';
import {FabricationFileAuthority} from '../../adapters/zeta/fabrication-authority-file.mjs';
import {Realisatio} from '../../adapters/zeta/realisatio.mjs';
import {describeObservedComposition} from '../../../MORPHOS/src/form/compositio.js';
import {compositeObservation} from '../../../ZETA/src/compositio-functionalis.mjs';
import {projectPhysicalWorld} from '../../../MORPHOS/src/projection/physical-observation.js';
import * as hydros from '../../../HYDROS/index.js';
import {NativeFabricationTransactions,nativeFabricationAuthorityDigest} from '../../adapters/zeta/native-fabrication-transaction.mjs';
import {FabricatioDriver} from '../../adapters/zeta/fabricatio-driver.mjs';
import {UniversalRuntime} from '../../src/universalis.mjs';
import {PerceptioSession} from '../../../ZETA/src/perceptio-session.mjs';import {ZetaGameBridge} from '../../../ZETA/src/game-bridge.js';
const {HydrosMaterials,cinematicaPhysicalWorldPort:v,fabricationPort:fabrica}=hydros;
const reg=new HydrosMaterials();for(const [id,density] of [['soil',2000],['water',1000],['rock',2000]])reg.registerSubstance({id,revision:1,properties:{density:{value:density,status:'estimated',source:'synthetic'}},provenance:{kind:'test',source:'synthetic'}});
const z=[0,0,0],q=[1,0,0,0],b=id=>({id,velocityMps:z,angularMomentum:z,orientation:q,shape:{kind:'box',halfM:[.05,.05,.05]},friction:.5,restitution:0});
const s=(id,kind,positionM,grams,porosity=0)=>({id,kind,positionM,grams,porosity,areaM2:1,capacityM3:1});
const cfg=g=>({matter:{registry:reg.snapshot(),materials:['soil','water','rock'].map(id=>({ref:{id,revision:1},latentUJPerG:id==='water'?2000000000:null})),slots:[s('soil','bed',[-1,0,0],[[10000,0,0],z,z],.5),s('water','vessel',[-1,0,0],[z,[0,10000,0],z]),s('mix','bulk',[0,0,0],[z,z,z],.3),s('joint','bulk',[0,.1,0],[z,z,z],.3),s('a','bulk',[-.5,.05,0],[z,z,[2000,0,0]]),s('b','bulk',[.5,.05,0],[z,z,[2000,0,0]])],actors:[{id:'agent',positionM:[0,0,0],reachM:2,forceN:1000,gripN:2000,gripFriction:.5,torqueNm:100,workUJ:1e10}],heatUJ:1e13,gravityMps2:g,handlingUJPerG:10,excavationUJPerG:100,compactionPa:100},bodies:[b('a'),b('b')],supports:[{...b('floor'),positionM:[0,-.05,0],massKg:1,shape:{kind:'box',halfM:[2,.05,2]}}]});

test('REALISATIO native disk authority, projection, refusal, retry and observation recovery',async t=>{
 const c=cfg(0);c.supports=[];c.matter.slots.find(x=>x.id==='a').positionM=[0,.2,0];c.matter.slots.find(x=>x.id==='b').positionM=[0,.1,0];c.matter.actors[0].positionM=[0,.2,0];c.actorBindings=[{actorId:'agent',bodyId:'a'}];
 c.matter.slots.push({...structuredClone(c.matter.slots.find(x=>x.id==='b')),id:'blank',positionM:[0,0,0]});
 const state=v.create(c),A='w:human:1',s=new PerceptioSession(new ZetaGameBridge({worldId:'w',config:{biology:'vita-v1',seed:27,width:3,height:3,initialPopulation:24,maxPopulation:80,maxTicks:2048}}),()=>[]);s.capture();
 let stored={version:1,scope:'w',checkpoint:v.checkpoint(state),records:[]},conflict=false,journal={version:1,entries:[]};
 const dir=await mkdtemp(join(tmpdir(),'fabricatio-'));t.after(()=>rm(dir,{recursive:true,force:true}));const file=join(dir,'world.json'),disk=await FabricationFileAuthority.open(file,stored);
 const authority={load:()=>disk.load(),compareAndSwap:async(expected,next)=>{if(conflict)return false;const ok=await disk.compareAndSwap(expected,next);if(ok)stored=await disk.load();return ok;}};
 const ports={hydros,authority,bindActor:()=> 'agent',authorize:()=>true,pin:'3e682337d4d053f28d19c18a6d0ebedceab33036'};
 const runtime=await UniversalRuntime.open({scope:'w',readBarrier:()=>s.publicView().tick,journalStore:{load:()=>structuredClone(journal),commit:x=>{journal=structuredClone(x);}},providers:[{id:'zeta',version:'1.28.0',offers:[],resolve:r=>r}]});
 const tx=new NativeFabricationTransactions(ports);let visible=false;const real=new Realisatio({transactions:tx,hydros,projectPhysicalWorld,observeLocally:()=>visible});const driver=new FabricatioDriver(runtime,s,{round(){}},{readLocal:()=>null,bind:()=>null,measure:()=>null,nativeFabrication:tx,realisatio:real});
 const plan={version:1,id:'fab-diagonal',expectedRevision:0,maxDurationS:0,budgets:[{actorId:'agent',maxWorkUJ:60000}],stages:[
 {command:{id:'fab-diagonal-stock',kind:'materialize-solid-stock',actor:'agent',slotId:'blank',shape:{kind:'box',halfM:[.05,.05,.05]}}},
 {command:{id:'fab-diagonal-hold',kind:'funded-constrain',actor:'agent',body:'b',group:'fab-diagonal-tool',constraintKind:'grip',contactIndices:[0,1,2,3],preloadN:100,maxForceN:100,maxTorqueNm:10,releaseDistanceM:.02}},
 {command:{id:'fab-diagonal-cut',kind:'cut-solid-body',actor:'agent',bodyId:'blank',newBodyId:'wedge',cutMode:'diagonal-prism-v1',diagonalAxes:[0,2],diagonalSign:1,partitionRatio:{numerator:1,denominator:2},toolBodyId:'b',gripGroup:'fab-diagonal-tool'},witnesses:[{kind:'body-present',bodyId:'wedge'}]}]};
 const q={id:plan.id,scope:'w',observer:A,tick:s.publicView().tick,expectedRevision:0,sourceProvenance:null,resources:[{slotId:'b',massG:2000},{slotId:'blank',massG:2000}],plan};
 const bad=structuredClone(q);bad.id=bad.plan.id='refusal';bad.plan.budgets[0].maxWorkUJ=59999;
 const failed=await driver.commitNativeFabrication(bad);assert.equal(failed.status,'refused');assert.deepEqual(stored.checkpoint,v.checkpoint(state));assert.equal(stored.records.length,1);
 const denied=await driver.commitNativeFabrication({...q,resources:[{slotId:'b',massG:1999},{slotId:'blank',massG:2000}]});assert.equal(denied.status,'refused-admission');assert.match(denied.reason,/stock unavailable/);assert.equal(stored.records.length,1);
 conflict=true;assert.equal((await driver.commitNativeFabrication(q)).status,'publication-conflict');assert.equal(stored.records.length,1);conflict=false;
 const out=await driver.commitNativeFabrication(q);assert.equal(out.status,'committed');assert.equal(out.receipt.workUJ,60000);
 const after=v.restore(stored.checkpoint);assert.equal(after.revision,3);assert.equal(fabrica.observe(after).slots.find(x=>x.slotId==='wedge').massG,1000);assert.deepEqual(v.audit(after).constituentG,v.audit(state).constituentG);
 assert.deepEqual(await driver.commitNativeFabrication(q),out);assert.equal(stored.records.length,2);assert.equal(out.learning.status,'not-observed');assert.deepEqual(s.physicalFabricationReport(A),[]);
 const view=await driver.projectNativeFabrication();assert.equal(view.revision,3);assert.ok(view.projection.bodies.some(b=>b.native.id==='wedge'));
 visible=true;assert.equal((await driver.recoverNativeFabrication(q.id)).status,'recorded');assert.equal((await driver.recoverNativeFabrication(bad.id)).status,'recorded');
 const reports=s.physicalFabricationReport(A);assert.equal(reports[0].experience.workUJ,60000);assert.equal(reports[1].experience.workUJ,0);assert.equal(reports[1].experience.status,'refused');
 assert.equal((await driver.recoverNativeFabrication(q.id)).status,'recorded');assert.deepEqual(s.physicalFabricationReport(A),reports);assert.deepEqual(s.physicalFabricationReport('w:human:2'),[]);assert.deepEqual(s.fabricationLearningReport(A),[]);
 const cp=s.checkpoint(),restored=PerceptioSession.restore(cp,x=>ZetaGameBridge.restore(x),()=>[]);assert.deepEqual(restored.physicalFabricationReport(A),reports);
 const reopened=await FabricationFileAuthority.open(file);assert.deepEqual(await reopened.load(),stored);assert.equal(await reopened.compareAndSwap('0'.repeat(64),stored),false);
 await writeFile(file+'.lock','stale lock',{flag:'wx'});assert.equal(await reopened.compareAndSwap(nativeFabricationAuthorityDigest(stored),stored),false);await unlink(file+'.lock');
 assert.equal((await driver.commitNativeFabrication({...q,id:'stale',plan:{...q.plan,id:'stale'}})).status,'revision-conflict');
 assert.deepEqual(await new NativeFabricationTransactions(ports).history(),stored.records);
 const corrupt=structuredClone(stored);corrupt.records[1].evidence.prepared.receipt.workUJ=0;const badTx=new NativeFabricationTransactions({...ports,authority:{load:()=>corrupt,compareAndSwap:()=>false}});await assert.rejects(badTx.history(),/record integrity/);
});

test('REALISATIO passive native assembly and later observation recovery from reopened disk authority',async t=>{
 const c=cfg(0);c.supports=[];c.matter.slots.find(x=>x.id==='a').positionM=[0,.1,0];c.matter.slots.find(x=>x.id==='b').positionM=[0,0,0];
 const b0=c.matter.slots.find(x=>x.id==='b');
 for(const [id,pos] of [['c',[.1,0,0]],['d',[-.1,0,0]]]){c.matter.slots.push({...structuredClone(b0),id,positionM:pos});c.bodies.push(b(id));}
 c.matter.actors[0].positionM=[0,.1,0];c.actorBindings=[{actorId:'agent',bodyId:'a'}];
 const state=v.create(c),A='w:human:1',s=new PerceptioSession(new ZetaGameBridge({worldId:'w',config:{biology:'vita-v1',seed:27,width:3,height:3,initialPopulation:24,maxPopulation:80,maxTicks:2048}}),()=>[]);s.capture();
 const dir=await mkdtemp(join(tmpdir(),'fabricatio-assembly-'));t.after(()=>rm(dir,{recursive:true,force:true}));const file=join(dir,'world.json'),initial={version:1,scope:'w',checkpoint:v.checkpoint(state),records:[]};
 const disk=await FabricationFileAuthority.open(file,initial),ports={hydros,authority:disk,bindActor:()=> 'agent',authorize:()=>true,pin:'3e682337d4d053f28d19c18a6d0ebedceab33036'};
 let journal={version:1,entries:[]};const runtime=await UniversalRuntime.open({scope:'w',readBarrier:()=>s.publicView().tick,journalStore:{load:()=>structuredClone(journal),commit:x=>{journal=structuredClone(x);}},providers:[{id:'zeta',version:'1.28.0',offers:[],resolve:r=>r}]});
 const tx=new NativeFabricationTransactions(ports),real=new Realisatio({transactions:tx,hydros,projectPhysicalWorld,observeLocally:()=>false});
 const driver=new FabricatioDriver(runtime,s,{round(){}},{readLocal:()=>null,bind:()=>null,measure:()=>null,nativeFabrication:tx,realisatio:real});
 const joint=(id,target)=>({command:{id,kind:'funded-attach-joint',actor:'agent',connectorBodyId:'b',gripGroup:'connector-grip',a:'b',b:target,jointId:id,jointKind:'ball',contactIndex:'centroid',maxGapM:.01,maxForceN:100,maxTorqueNm:10,maxMotorEffort:0},witnesses:[{kind:'joint-present',jointId:id}]});
 const plan={version:1,id:'fab-joints',expectedRevision:0,maxDurationS:0,budgets:[{actorId:'agent',maxWorkUJ:60000}],stages:[
 {command:{id:'fab-hold-connector',kind:'funded-constrain',actor:'agent',body:'b',group:'connector-grip',constraintKind:'grip',contactIndices:[0,1,2,3],preloadN:100,maxForceN:100,maxTorqueNm:10,releaseDistanceM:.02},witnesses:[{kind:'grip-active',group:'connector-grip'}]},
 joint('fab-bc','c'),joint('fab-bd','d'),
 {command:{id:'fab-release-connector',kind:'release-constraint',actor:'agent',group:'connector-grip'},witnesses:[{kind:'grip-released',group:'connector-grip'}]}]};
 const q={id:plan.id,scope:'w',observer:A,tick:s.publicView().tick,expectedRevision:0,sourceProvenance:null,resources:['b','c','d'].map(slotId=>({slotId,massG:2000})),plan};
 const result=await driver.commitNativeFabrication(q);assert.equal(result.status,'committed');assert.equal(result.receipt.workUJ,60000);assert.equal(result.learning.status,'not-observed');
 const view=await driver.projectNativeFabrication(),assembly=view.fabricationAssemblies.find(a=>a.bodyIds.includes('b'));
 assert.deepEqual(assembly.bodyIds,['b','c','d']);assert.equal(assembly.nativeStockMassG,6000);assert.equal(view.projection.joints.length,2);assert.equal(view.revision,4);
 const native=v.restore((await disk.load()).checkpoint),description=describeObservedComposition('w',hydros.physicalObservationPortV5.world(native,{includeContacts:false}),{rootRole:'b',bindings:['b','c','d'].map(bodyId=>({role:bodyId,bodyId}))});
 const observed=compositeObservation(description);assert.deepEqual(observed.components,[['b','c','d']]);assert.equal(observed.massKg,6);assert.equal(observed.edges.length,2);assert.equal(observed.discoveredFunction,null);
 assert.deepEqual(v.audit(v.restore((await disk.load()).checkpoint)).constituentG,v.audit(state).constituentG);
 // Recover from a reopened authoritative store and restored private session at a later barrier.
 const cp=s.checkpoint(),u=PerceptioSession.restore(cp,x=>ZetaGameBridge.restore(x),()=>[]);u.step();u.capture();
 const reopened=await FabricationFileAuthority.open(file),newTx=new NativeFabricationTransactions({...ports,authority:reopened}),newReal=new Realisatio({transactions:newTx,hydros,projectPhysicalWorld,observeLocally:()=>true});
 const restoredRuntime=await UniversalRuntime.open({scope:'w',readBarrier:()=>u.publicView().tick,journalStore:{load:()=>structuredClone(journal),commit:x=>{journal=structuredClone(x);}},providers:[{id:'zeta',version:'1.28.0',offers:[],resolve:r=>r}]});
 const restoredDriver=new FabricatioDriver(restoredRuntime,u,{round(){}},{readLocal:()=>null,bind:()=>null,measure:()=>null,nativeFabrication:newTx,realisatio:newReal});
 const before=await reopened.load();assert.equal((await restoredDriver.recoverNativeFabrication(q.id)).status,'recorded');
 const experience=u.physicalFabricationReport(A)[0];assert.equal(experience.observedTick,u.publicView().tick);assert.equal(experience.experience.transactionTick,q.tick);assert.ok(experience.observedTick>q.tick);assert.deepEqual(await reopened.load(),before);
 assert.equal((await restoredDriver.recoverNativeFabrication(q.id)).status,'recorded');assert.equal(u.physicalFabricationReport(A).length,1);
});

test('CONTINUITAS materialization and cut across barriers; stale mass denied, prior result retained',async()=>{
 const c=cfg(0);c.supports=[];c.matter.slots.find(x=>x.id==='a').positionM=[0,.2,0];c.matter.slots.find(x=>x.id==='b').positionM=[0,.1,0];c.matter.actors[0].positionM=[0,.2,0];c.actorBindings=[{actorId:'agent',bodyId:'a'}];
 c.matter.slots.push({...structuredClone(c.matter.slots.find(x=>x.id==='b')),id:'blank',positionM:[0,0,0]});
 const state=v.create(c),A='w:human:1',s=new PerceptioSession(new ZetaGameBridge({worldId:'w',config:{biology:'vita-v1',seed:27,width:3,height:3,initialPopulation:24,maxPopulation:80,maxTicks:2048}}),()=>[]);s.capture();
 let stored={version:1,scope:'w',checkpoint:v.checkpoint(state),records:[]},journal={version:1,entries:[]};
 const authority={load:()=>structuredClone(stored),compareAndSwap:(expected,next)=>{if(expected!==nativeFabricationAuthorityDigest(stored))return false;stored=structuredClone(next);return true;}};
 const ports={hydros,authority,bindActor:()=> 'agent',authorize:()=>true,pin:'3e682337d4d053f28d19c18a6d0ebedceab33036'};
 const runtime=await UniversalRuntime.open({scope:'w',readBarrier:()=>s.publicView().tick,journalStore:{load:()=>structuredClone(journal),commit:x=>{journal=structuredClone(x);}},providers:[{id:'zeta',version:'1.28.0',offers:[],resolve:r=>r}]});
 const tx=new NativeFabricationTransactions(ports),driver=new FabricatioDriver(runtime,s,{round(){}},{readLocal:()=>null,bind:()=>null,measure:()=>null,nativeFabrication:tx});
 const plan={version:1,id:'stage1',expectedRevision:0,maxDurationS:0,budgets:[{actorId:'agent',maxWorkUJ:20000}],stages:[{command:{id:'s1-stock',kind:'materialize-solid-stock',actor:'agent',slotId:'blank',shape:{kind:'box',halfM:[.05,.05,.05]}}}]};
 const q={id:plan.id,scope:'w',observer:A,tick:s.publicView().tick,expectedRevision:0,sourceProvenance:null,resources:[{slotId:'blank',massG:2000}],plan};
 const first=await driver.commitNativeFabrication(q);assert.equal(first.status,'committed',first.reason);assert.equal(first.receipt.workUJ,20000);assert.equal(v.restore(stored.checkpoint).revision,1);
 s.step();s.capture();
 const next={...q,id:'stage2',tick:s.publicView().tick,expectedRevision:1,continuationOf:first.provenance,resources:[{slotId:'b',massG:2000},{slotId:'blank',massG:2000}],plan:{version:1,id:'stage2',expectedRevision:1,maxDurationS:0,budgets:[{actorId:'agent',maxWorkUJ:60000}],stages:[
 {command:{id:'s2-hold',kind:'funded-constrain',actor:'agent',body:'b',group:'s2-tool',constraintKind:'grip',contactIndices:[0,1,2,3],preloadN:100,maxForceN:100,maxTorqueNm:10,releaseDistanceM:.02}},
 {command:{id:'s2-cut',kind:'cut-solid-body',actor:'agent',bodyId:'blank',newBodyId:'wedge',cutMode:'diagonal-prism-v1',diagonalAxes:[0,2],diagonalSign:1,partitionRatio:{numerator:1,denominator:2},toolBodyId:'b',gripGroup:'s2-tool'}}]}};
 const bad=structuredClone(next);bad.resources[1].massG=1999;
 assert.equal((await driver.commitNativeFabrication(bad)).status,'refused-admission');assert.equal(stored.records.length,1);assert.equal(v.restore(stored.checkpoint).revision,1);
 assert.equal((await driver.commitNativeFabrication({...next,continuationOf:'0'.repeat(64)})).status,'refused-admission');
 const out=await driver.commitNativeFabrication(next);assert.equal(out.status,'committed',out.reason);assert.equal(out.receipt.workUJ,40000);assert.equal(v.restore(stored.checkpoint).revision,3);assert.equal(stored.records.length,2);
 assert.deepEqual(await driver.commitNativeFabrication(next),out);assert.deepEqual(await new NativeFabricationTransactions(ports).history(),stored.records);
});

test('RESERVATIO durable shared CAS leases, concurrent claims, release and expiry',async t=>{
 const c=cfg(0);c.supports=[];c.matter.slots.find(x=>x.id==='a').positionM=[0,.2,0];c.matter.slots.find(x=>x.id==='b').positionM=[0,.1,0];c.matter.actors[0].positionM=[0,.2,0];c.actorBindings=[{actorId:'agent',bodyId:'a'}];c.matter.slots.push({...structuredClone(c.matter.slots.find(x=>x.id==='b')),id:'blank',positionM:[0,0,0]});
 const state=v.create(c),A='w:human:1',B='w:human:2',s=new PerceptioSession(new ZetaGameBridge({worldId:'w',config:{biology:'vita-v1',seed:27,width:3,height:3,initialPopulation:24,maxPopulation:80,maxTicks:2048}}),()=>[]);s.capture();
 const dir=await mkdtemp(join(tmpdir(),'fabricatio-reservation-'));t.after(()=>rm(dir,{recursive:true,force:true}));const file=join(dir,'world.json'),initial={version:1,scope:'w',checkpoint:v.checkpoint(state),records:[]};
 const disk=await FabricationFileAuthority.open(file,initial),ports={hydros,authority:disk,bindActor:()=> 'agent',authorize:()=>true,authorizeReservation:()=>true,pin:'3e682337d4d053f28d19c18a6d0ebedceab33036'};
 let journal={version:1,entries:[]};const runtime=await UniversalRuntime.open({scope:'w',readBarrier:()=>s.publicView().tick,journalStore:{load:()=>structuredClone(journal),commit:x=>{journal=structuredClone(x);}},providers:[{id:'zeta',version:'1.28.0',offers:[],resolve:r=>r}]});
 const tx=new NativeFabricationTransactions(ports),driver=new FabricatioDriver(runtime,s,{round(){}},{readLocal:()=>null,bind:()=>null,measure:()=>null,nativeFabrication:tx});
 const tick=()=>s.publicView().tick,lease={id:'lease-a',kind:'reserve',observer:A,scope:'w',tick:tick(),expectedRevision:0,expiresTick:tick()+2,resources:[{slotId:'blank',massG:2000}]};
 const first=await driver.changeFabricationReservation(lease);assert.equal(first.status,'reserved');assert.deepEqual(await driver.changeFabricationReservation(lease),first);
 const other={...lease,id:'lease-b',observer:B};assert.equal((await driver.changeFabricationReservation(other)).status,'refused-admission');
 const plan={version:1,id:'materialize',expectedRevision:0,maxDurationS:0,budgets:[{actorId:'agent',maxWorkUJ:20000}],stages:[{command:{id:'stock',kind:'materialize-solid-stock',actor:'agent',slotId:'blank',shape:{kind:'box',halfM:[.05,.05,.05]}}}]};
 const q={id:plan.id,scope:'w',observer:B,tick:tick(),expectedRevision:0,sourceProvenance:null,resources:lease.resources,plan};
 assert.equal((await driver.commitNativeFabrication(q)).status,'refused-admission');assert.deepEqual((await disk.load()).checkpoint,initial.checkpoint);
 const release={id:'release-a',kind:'release',leaseId:lease.id,observer:A,scope:'w',tick:tick(),expectedRevision:0};assert.equal((await driver.changeFabricationReservation({...release,observer:B})).status,'refused-admission');
 assert.equal((await driver.changeFabricationReservation(release)).status,'released');
 assert.equal((await driver.changeFabricationReservation(other)).status,'reserved');
 s.step();s.capture();const reopened=await FabricationFileAuthority.open(file),replay=new NativeFabricationTransactions({...ports,authority:reopened});assert.equal((await replay.reservations(tick())).find(x=>x.id==='lease-b').status,'active');
 s.step();s.capture();assert.equal((await replay.reservations(tick())).find(x=>x.id==='lease-b').status,'expired');
 const next={...q,observer:A,tick:tick()};const out=await driver.commitNativeFabrication(next);assert.equal(out.status,'committed',out.reason);assert.equal(out.receipt.workUJ,20000);assert.equal((await reopened.load()).reservationEvents.length,3);assert.equal((await replay.history()).length,1);
});
