import {closedMatterBalance,assertExact,auditSubjectiveBatch} from '../../src/verificatio.mjs';
import {captureBundle,restoreBundle,saveBundle,CheckpointCoordinator} from '../../src/persistentia.mjs';
import {ZetaGameBridge} from '../../../ZETA/src/game-bridge.js';
import {PerceptioSession} from '../../../ZETA/src/perceptio-session.mjs';
import {Temporis} from '../../src/temporis.mjs';
import {nativeTickPort} from '../../adapters/temporis/native-clock.mjs';
const sensor=m=>m;
function makeSensors(feeds){return ({observer,tick})=>{if(!feeds.has(observer))feeds.set(observer,new SubjectiveFeed(observer,sensor));return feeds.get(observer).sample(tick,[]);};}
const clockPorts=z=>[nativeTickPort({id:'zeta',period:1,order:0,readTick:()=>z.publicView().tick,step:()=>z.stepExperimental({metacognitive:true})})];
import {ProvenanceGraph,transactionProvenance,SubjectiveFeed,recordRecovery} from '../../src/causalitas.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openFileJournal} from '../../adapters/transactio/file-journal.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';
import {connectPhysicalObservation} from '../../adapters/hydros/physical-observation.mjs';
import {CoupledPhysicalObservationWorld} from '../../src/physical-observation.mjs';
import {DurablePhysicalWorld} from '../../src/durable-physical-world.mjs';
import {materialProvider} from '../../adapters/transactio/material-provider.mjs';
import {canonicalIntent} from '../../src/intent-ledger.mjs';
import {DurableIntentLedger} from '../../src/transactio.mjs';import {ProviderRegistry,persistentRef} from '../../src/contractus-registry.mjs';
test('durable intent dispatch uses native material transfer and preserves mass on retry',async t=>{
 const load=(root,file)=>import(pathToFileURL(resolve(root,file)).href);
 const h=await load(process.env.HYDROS_OBSERVATION_ROOT,'index.js'),m=await load(process.env.MORPHOS_OBSERVATION_ROOT,'src/index.js');
 const reg=new h.HydrosMaterials();reg.registerSubstance({id:'soil',revision:1,properties:{density:{value:2000,status:'estimated',source:'test'}},provenance:{kind:'test',source:'test'}});
 const slot=(id,kind,positionM,grams)=>({id,kind,positionM,grams:[[grams,0,0]],porosity:.3,areaM2:1,capacityM3:1});
 const initial=h.physicalWorldPort.create({matter:{registry:reg.snapshot(),materials:[{ref:{id:'soil',revision:1},latentUJPerG:null}],slots:[slot('soil','bed',[-1,0,0],10000),slot('mix','bulk',[0,0,0],0)],actors:[{id:'agent',positionM:[0,0,0],reachM:2,forceN:1000,gripN:2000,gripFriction:.5,torqueNm:100,workUJ:1e10}],heatUJ:1e13,gravityMps2:0,handlingUJPerG:10,excavationUJPerG:100,compactionPa:100},bodies:[],supports:[]});
 const bridge=connectPhysicalObservation(h,m);const directory=mkdtempSync(join(tmpdir(),'transactio-native-')),path=join(directory,'world.json');let physicalStore=openFileJournal(path);t.after(()=>{physicalStore.close();rmSync(directory,{recursive:true,force:true});});
 let world=new DurablePhysicalWorld(bridge,h.physicalWorldPort,physicalStore,{scope:'world:transactio',initialState:initial});
 const feeds=new Map(),z=new PerceptioSession(new ZetaGameBridge({worldId:'world',config:{biology:'vita-v1',seed:27,width:3,height:3,initialPopulation:24,maxPopulation:80,maxTicks:2048}}),makeSensors(feeds)),clock=new Temporis({quantumNs:1,ports:clockPorts(z)});
 await clock.advanceTo(1);
 const actor=persistentRef('zeta','human','world:human:1'),target=persistentRef('hydros','slot','soil');assert.ok(z.publicView().individuals.some(x=>x.id===actor.key));
 const p=materialProvider({provider:'hydros',world,currentTick:()=>z.publicView().tick,actorBinding:r=>r.key===actor.key&&z.publicView().individuals.some(x=>x.id===r.key)?'agent':null});
 const registry=new ProviderRegistry();registry.register('hydros',[p.offer]);let calls=0;
 const deps={registry,resolvers:new Map([['zeta',r=>r],['hydros',p.resolve]]),executors:new Map([['hydros',i=>{calls++;return p.execute(i);} ]])};
 let snapshot={version:1,entries:[]};const store={load:()=>structuredClone(snapshot),commit:s=>{snapshot=structuredClone(s);}};
 const operation={kind:'excavate',actor:'agent',from:'soil',to:'mix',constituent:0,phase:'solid',grams:1000},intent={id:'excavate1',tick:1,actor,target,capability:p.offer,parameters:{expectedRevision:0,operation}};
 const l=await DurableIntentLedger.open(store,deps),result=await l.submit(intent);assert.equal(result.status,'confirmed');assert.equal(result.data.nativeReceipt.result.grams,1000);
 const canonicalOperation=canonicalIntent(intent).parameters.operation;
 const command={id:intent.id,kind:'matter',expectedRevision:0,operation:canonicalOperation};
 const expected=h.physicalWorldPort.step(initial,command);assertExact(world.nativeState(),expected.state);assertExact(result.data.nativeReceipt,expected.receipt);assert.equal(closedMatterBalance(initial,world.nativeState()).conserved,true);
 const restored=h.physicalWorldPort.restore(h.physicalWorldPort.checkpoint(world.nativeState()));assert.deepEqual(restored,expected.state);const nativeRetry=h.physicalWorldPort.step(restored,command);assert.equal(nativeRetry.retry,true);assert.deepEqual(nativeRetry.state,expected.state);
 assert.equal(world.nativeState().matter.slots.reduce((a,s)=>a+s.grams[0][0],0),10000);
 const reopened=await DurableIntentLedger.open(store,deps);assert.deepEqual(await reopened.submit(intent),result);assert.equal(calls,1);
 assert.equal((await reopened.submit({...intent,id:'stale'})).reason,'revision-conflict');assert.equal(world.nativeState().revision,1);
 // Inject a lost acknowledgement after a real, durably checkpointed native mutation.
 await clock.advanceTo(2);
 const second={...intent,id:'excavate2',tick:2,parameters:{expectedRevision:1,operation}};
 let saves=0;const failing={load:store.load,commit:s=>{if(++saves===2)throw Error('lost acknowledgement');store.commit(s);}};
 const interrupted=await DurableIntentLedger.open(failing,deps);await assert.rejects(interrupted.submit(second));assert.equal(world.nativeState().revision,2);
 physicalStore.close();physicalStore=openFileJournal(path);
 const recoveredWorld=new DurablePhysicalWorld(bridge,h.physicalWorldPort,physicalStore,{scope:'world:transactio'});
 // Capture the pending journal and physical revision together under the quiescent test barrier.
 const pendingLedger=await DurableIntentLedger.open(store,deps),audit=new ProvenanceGraph('world:transactio');
 audit.appendBatch(transactionProvenance({intent:second,state:'terminal',result:{intentId:second.id,status:'uncertain',reason:'recovery-required'}},{intentId:'intent2',resultId:'uncertain2',intentTime:2,resultTime:2}));
 const bundleOptions={scope:'world:transactio',readBarrier:()=>clock.now,ports:[
  {id:'feeds',version:'1.0.0',capture:()=>[...feeds.values()].map(x=>x.snapshot()),validate:(s,b)=>Array.isArray(s)&&s.every(x=>x.tick<=b),restore:s=>new Map(s.map(x=>[x.observer,SubjectiveFeed.restore(x,sensor)]))},
  {id:'zeta',version:'1.25.0',capture:()=>z.checkpoint(),validate:(s,b)=>s.tick===b,restore:(s,prior)=>PerceptioSession.restore(s,x=>ZetaGameBridge.restore(x),makeSensors(prior.get('feeds')))},
  {id:'temporis',version:'1.0.0',capture:()=>clock.snapshot(),validate:(s,b)=>s.now===b,restore:(s,prior)=>Temporis.restore(s,clockPorts(prior.get('zeta')))},
  {id:'causalitas',version:'1.0.0',capture:()=>audit.snapshot(),validate:(s,b)=>s.scope==='world:transactio'&&s.rows.every(x=>x.timeQuanta<=b),restore:s=>ProvenanceGraph.restore(s)},
  {id:'hydros',version:'1.0.0',capture:()=>h.physicalWorldPort.checkpoint(recoveredWorld.nativeState()),validate:s=>h.physicalWorldPort.restore(s).revision===2,restore:s=>new CoupledPhysicalObservationWorld(bridge,{scope:'world:transactio',state:h.physicalWorldPort.restore(s)})},
  {id:'journal',version:'1.0.0',capture:()=>pendingLedger.checkpoint(),validate:s=>s.version===1&&Array.isArray(s.entries),restore:(s,prior)=>{
   const zr=prior.get('zeta'),p=materialProvider({provider:'hydros',world:prior.get('hydros'),currentTick:()=>zr.publicView().tick,actorBinding:r=>r.key===actor.key&&zr.publicView().individuals.some(x=>x.id===r.key)?'agent':null});
   let journal=structuredClone(s);const saved={load:()=>structuredClone(journal),commit:x=>{journal=structuredClone(x);}};
   return {provider:p,ledger:new DurableIntentLedger(saved,{...deps,resolvers:new Map([['zeta',r=>r],['hydros',p.resolve]]),executors:new Map([['hydros',()=>{throw Error('recovery cannot dispatch');}]])},s)};
  }}
 ]};
 const coordinator=new CheckpointCoordinator(bundleOptions),bundle=await coordinator.capture();
 const archivePath=join(directory,'aggregate.json');let archive=openFileJournal(archivePath);
 try{saveBundle(archive,bundle,bundleOptions);archive.close();archive=openFileJournal(archivePath);
 const aggregate=restoreBundle(archive.load(),bundleOptions).instances;
 const restoredPair=aggregate.get('journal'),restoredPhysical=aggregate.get('hydros');
 assert.equal((await restoredPair.ledger.submit(second)).status,'uncertain');
 const bundleReceipt=await restoredPair.ledger.reconcile(second.id,restoredPair.provider.reconcile);
 assert.equal(bundleReceipt.data.nativeReceipt.revision,2);
 assertExact(restoredPhysical.nativeState(),recoveredWorld.nativeState());assert.equal(closedMatterBalance(initial,restoredPhysical.nativeState()).conserved,true);
 assert.equal(restoredPhysical.nativeState().matter.slots.reduce((a,s)=>a+s.grams[0][0],0),10000);
 assert.deepEqual(restoredPhysical.observe(),recoveredWorld.observe());
 const zr=aggregate.get('zeta'),cr=aggregate.get('temporis'),ar=aggregate.get('causalitas');
 assert.deepEqual(zr.publicView(),z.publicView());assert.deepEqual(zr.checkpoint(),z.checkpoint());assert.deepEqual(ar.snapshot(),audit.snapshot());
 recordRecovery(ar,await restoredPair.ledger.inspect(second.id),{intentId:'intent2',uncertaintyId:'uncertain2',resultId:'receipt2',resultTime:2});
 assert.equal(ar.get('receipt2').kind,'receipt');assert.equal(audit.get('receipt2'),null);
 await clock.advanceTo(3);await cr.advanceTo(3);assert.deepEqual(zr.checkpoint(),z.checkpoint());assert.deepEqual(cr.snapshot(),clock.snapshot());assert.deepEqual([...aggregate.get('feeds').values()].map(x=>x.snapshot()),[...feeds.values()].map(x=>x.snapshot()));
 }finally{archive.close();}
 const recoveredProvider=materialProvider({provider:'hydros',world:recoveredWorld,currentTick:()=>z.publicView().tick,actorBinding:r=>r.key===actor.key?'agent':null});
 const recovery=await DurableIntentLedger.open(store,deps);
 const uncertain=await recovery.submit(second);assert.equal(uncertain.status,'uncertain');const graph=new ProvenanceGraph('world:transactio');graph.appendBatch(transactionProvenance({intent:second,state:'terminal',result:uncertain},{intentId:'intent2',resultId:'uncertain2',intentTime:2,resultTime:3}));const confirmed=await recovery.reconcile(second.id,recoveredProvider.reconcile);
 assert.equal(confirmed.data.nativeReceipt.revision,2);assert.equal(recoveredWorld.nativeState().revision,2);assert.equal(calls,3);
 assert.deepEqual(await recovery.submit(second),confirmed);assert.equal(calls,3);
 const entry=await recovery.inspect(second.id);recordRecovery(graph,entry,{intentId:'intent2',uncertaintyId:'uncertain2',resultId:'receipt2',resultTime:3});assert.equal(graph.get('receipt2').kind,'receipt');assert.equal(graph.get('uncertain2').kind,'uncertain');assert.deepEqual(graph.get('receipt2').parents,['intent2','uncertain2']);
 const feed=new SubjectiveFeed('world:human:1',m=>({subject:'local:excavation',kind:'self-outcome:excavate',signals:[{name:'mass',unit:'g',value:m.result.grams,sigma:0}]}));const perceived=feed.sample(2,[confirmed.data.nativeReceipt]);assert.equal(auditSubjectiveBatch(perceived,{observer:'world:human:1',tick:2}).status,'verified');assert.equal(perceived[0].signals[0].value,1000);assert.equal(Object.hasOwn(perceived[0],'parents'),false);assert.equal(JSON.stringify(perceived).includes('excavate2'),false);
 assert.equal(recoveredWorld.nativeState().matter.slots.reduce((a,s)=>a+s.grams[0][0],0),10000);
 assert.throws(()=>new DurablePhysicalWorld(bridge,h.physicalWorldPort,physicalStore,{scope:'foreign'}));
 assert.throws(()=>recoveredProvider.reconcile({...second,parameters:{...second.parameters,operation:{...operation,grams:2000}}}));
 assert.equal(recoveredProvider.reconcile({...second,id:'absent'}),null);
 const persisted=physicalStore.load(),failureStore={load:()=>structuredClone(persisted),commit:()=>{throw Error('injected disk failure');}};
 const failedWorld=new DurablePhysicalWorld(bridge,h.physicalWorldPort,failureStore,{scope:'world:transactio'});
 assert.throws(()=>failedWorld.step({id:'failed',kind:'matter',expectedRevision:2,operation:canonicalOperation}),/injected disk failure/);
 assert.throws(()=>failedWorld.nativeState());
 assert.deepEqual(physicalStore.load(),persisted);
 // Generated real native transfers, isolated from the earlier recovery scenario.
 let generated=new CoupledPhysicalObservationWorld(bridge,{scope:'world:generated',state:initial}),reference=initial,seed=27,total=0;
 for(let i=0;i<24;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;const grams=1+seed%100;total+=grams;
  const command={id:'generated:'+i,kind:'matter',expectedRevision:i,operation:{...canonicalOperation,grams}};
  const result=generated.step(command),expected=h.physicalWorldPort.step(reference,command);
  assert.equal(result.status,'committed');assertExact(generated.nativeState(),expected.state);assertExact(result.receipt,expected.receipt);
  assert.equal(closedMatterBalance(initial,generated.nativeState()).conserved,true);reference=expected.state;
  if(i%4===0){
   const snapshot=h.physicalWorldPort.checkpoint(generated.nativeState()),restored=h.physicalWorldPort.restore(snapshot);
   generated=new CoupledPhysicalObservationWorld(bridge,{scope:'world:generated',state:restored});const before=generated.nativeState();
   assert.equal(generated.step(command).status,'retry');assertExact(generated.nativeState(),before);
   assert.throws(()=>generated.step({...command,id:'stale:'+i}));assertExact(generated.nativeState(),before);
  }
 }
 assert.equal(generated.nativeState().matter.slots.find(s=>s.id==='mix').grams[0][0],total);
});
