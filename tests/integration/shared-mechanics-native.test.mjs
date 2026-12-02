import test from 'node:test';import assert from 'node:assert/strict';import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';import {connectSharedMechanics,SharedMechanics,advanceSharedUnderGate,bindSharedAnatomy,SharedAnatomyRegistry} from '../../adapters/hydros/shared-mechanics.mjs';
import {CheckpointCoordinator,restoreBundle} from '../../src/persistentia.mjs';
const load=(root,file)=>import(pathToFileURL(resolve(root,file)).href);
const h=await load(process.env.SHARED_HYDROS_ROOT,'index.js'),m=await load(process.env.SHARED_MORPHOS_ROOT,'src/index.js'),{createSocietasFixture}=await load(process.env.SHARED_HYDROS_ROOT,'examples/societas-fixture.js');
const eq={gain:.1,maxLinearMps:.25,maxAngularRadps:2};
test('CP-03 AUTONOMIA actual shared collision and exact native receipt',()=>{
 const body=(id,x,v)=>({id,positionM:[x,0,0],shape:{kind:'sphere',radiusM:.125},massKg:1,fixed:false,velocityMps:[v,0,0],angularMomentum:[0,0,0],orientation:[1,0,0,0],friction:0,restitution:0});
 const state=h.cinematicaPort.create({gravityMps2:[0,0,0],bodies:[body('a',-.125,1),body('b',.125,-1)],actuators:[]}),groups=['a','b'].map(id=>({id,bodyIds:[id],contractions:[]})),execution={durationS:.004,actuationSteps:2,iterations:48,skinM:.001,observeMobileReactions:true};
 const port=connectSharedMechanics(h,{mode:'autonomia'}),host=new SharedMechanics(port,{state,groups}),expected=h.autonomiaPort.stepShared(state,groups,execution),r=host.step({expectedRevision:0,barrier:7,execution},()=>7);
 assert.deepEqual(host.checkpoint().state,expected.state);assert.deepEqual(r.report,expected.report);assert.equal(r.stamp.controllerTick,null);assert.ok(r.report.solver.constraints.some(c=>c.mobileContactReactions.length));assert.equal(r.stamp.barrier,7);
 const saved=host.checkpoint();assert.throws(()=>host.step({expectedRevision:0,barrier:7,execution},()=>7),/stale/);assert.deepEqual(host.checkpoint(),saved);
});
for(const mode of ['societas','coexistentia','multitudo'])test('CP-03 '+mode+' native phases, partition, ledger, restoration and refusal',()=>{
 const s=createSocietasFixture({...(mode==='multitudo'?{populationProfile:h.multitudoPort.profile,iterationsByMember:[32,48]}:{})});
 if(mode==='coexistentia'){const c=s.members[0].controller;c.mode='stalled';c.reason='test-stop';c.event.status='stalled';}
 const execution=mode==='multitudo'?{}:mode==='coexistentia'?{equilibrium:eq,globalShadowBudget:0}:{equilibrium:eq};
 const port=connectSharedMechanics(h,{mode}),host=new SharedMechanics(port,{state:s}),native=h[mode+'Port'].step(s,execution);
 const r=host.step({expectedRevision:0,barrier:1,execution},()=>1);assert.deepEqual(r.report,native.report);assert.deepEqual(host.checkpoint().state,native.state);
 assert.equal(r.stamp.controllerTick,1);assert.equal(r.observation.roster.length,2);assert.deepEqual(r.observation.bodies,native.state.world.bodies);assert.equal(r.observation.materialObservation,null);assert.equal(r.report.workUJ,r.report.members.reduce((n,x)=>n+x.receipt.workUJ,0));
 if(mode==='coexistentia')assert.equal(r.report.members[0].receipt.passive,true);
 if(mode==='multitudo')assert.ok(r.report.islandExecution.some(e=>e.islands.localSkippedPasses>0));
 const saved=host.checkpoint(),restored=SharedMechanics.restore(port,saved);assert.deepEqual(restored.observe(),host.observe());
 let reads=0;assert.throws(()=>host.step({expectedRevision:1,barrier:2,execution},()=>++reads===1?2:3),/barrier drift/);assert.deepEqual(host.checkpoint(),saved);
});
test('CP-04 shared state captured through existing checkpoint gate; CP-05/06 explicit region binding with MORPHOS',async()=>{
 const state=createSocietasFixture(),port=connectSharedMechanics(h,{mode:'societas'}),host=new SharedMechanics(port,{state});let barrier=1;
 const checkpointPort={id:'shared-mechanics',version:'1.0.0',capture:()=>host.checkpoint(),validate:(s,b)=>{try{return SharedMechanics.restore(port,s).observe().stamp?.barrier===b;}catch{return false;}},restore:s=>SharedMechanics.restore(port,s)};
 const opts={scope:'w',ports:[checkpointPort],readBarrier:()=>barrier},gate=new CheckpointCoordinator(opts);
 await advanceSharedUnderGate({advance:f=>gate.run(f)},host,{expectedRevision:0,barrier,execution:{equilibrium:eq}},()=>barrier);
 const restored=restoreBundle(await gate.capture(),opts).instances.get('shared-mechanics');assert.deepEqual(restored.observe(),host.observe());
 const row={id:'w:human:1',kind:'human',nativeId:1,species:'human',sex:'female',stage:'adult',growth:1,ageTicks:30,bornTick:0,parents:[],gestation:{active:false},physiology:{},inheritedMorphology:null,body:{position:null,positionFrame:null,action:'rest',activity:null,posture:null,manipulation:null,objectRefs:null,targetPosition:null,executionStatus:'unknown'}},view={schema:1,worldId:'w',tick:12,organisms:[row]},population=new m.RepresentationPopulation({worldId:'w',visualAlgorithm:2});
 population.apply({view,delta:{schema:1,worldId:'w',tick:12,fromTick:null,created:[row],updated:[],removed:[]}});
 const observation=host.observe(),g=observation.roster[0],binding={organismId:row.id,groupId:g.id,regions:[{regionId:'torso',attachmentId:'body',bodyId:g.bodyIds[0]}]},input={representation:view,observation,projection:population,bindings:[binding],barrier};
 const out=bindSharedAnatomy(input);assert.equal(out.biologicalTick,12);assert.equal(out.mechanicalRevision,1);assert.equal(out.rows[0].frameTransform,null);assert.equal(out.rows[0].regions.find(x=>x.regionId==='torso').bodyId,g.bodyIds[0]);assert.equal(out.rows[0].regions.find(x=>x.regionId==='head').bodyId,null);
 const registry=new SharedAnatomyRegistry('w');assert.deepEqual(registry.sample(input,{add:[binding]}),out);const saved=registry.checkpoint(),reg2=SharedAnatomyRegistry.restore(saved);assert.deepEqual(reg2.sample(input),out);assert.throws(()=>reg2.sample(input,{retire:[row.id]}),/retirement/);assert.deepEqual(reg2.checkpoint(),saved);
 const empty={...view,tick:13,organisms:[]},retired=reg2.sample({...input,representation:empty},{retire:[row.id]});assert.equal(retired.rows.length,0);assert.equal(reg2.checkpoint().retired.length,1);const nextRow={...row,id:'w:human:2',nativeId:2},nextView={...view,tick:14,organisms:[nextRow]};assert.throws(()=>reg2.sample({...input,representation:nextView},{add:[{...binding,organismId:nextRow.id}]}),/reuse/);
 assert.throws(()=>bindSharedAnatomy({...input,barrier:2}),/stamp/);assert.throws(()=>bindSharedAnatomy({...input,bindings:[{...binding,regions:[{...binding.regions[0],bodyId:observation.roster[1].bodyIds[0]}]}]}),/association/);
});
