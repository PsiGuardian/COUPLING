import test from 'node:test';import assert from 'node:assert/strict';
import {resolve,join} from 'node:path';import {pathToFileURL} from 'node:url';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';
import {ZetaGameBridge} from '../../../ZETA/src/game-bridge.js';import {PerceptioSession} from '../../../ZETA/src/perceptio-session.mjs';
import {SubjectiveFeed} from '../../src/causalitas.mjs';
import {UniversalRuntime} from '../../src/universalis.mjs';
import {persistentRef} from '../../src/contractus-registry.mjs';
import {connectPhysicalObservation} from '../../adapters/hydros/physical-observation.mjs';
import {CoupledPhysicalObservationWorld} from '../../src/physical-observation.mjs';
import {bondProvider} from '../../adapters/transactio/bond-provider.mjs';
import {dispatchAgency,recoverAgency} from '../../adapters/zeta/material-agency.mjs';
import {openFileJournal} from '../../adapters/transactio/file-journal.mjs';
import {closedMatterBalance,assertExact} from '../../src/verificatio.mjs';
const store=(s={version:1,entries:[]})=>({load:()=>structuredClone(s),commit:n=>{s=structuredClone(n);}});
const goal={metric:'active-links',unit:'link'},law={dryFactor:.1,peakFactor:.5,wetFactor:.2,peakSaturation:.5};
const load=(root,file)=>import(pathToFileURL(resolve(root,file)).href);
const sensorPolicy=m=>m;
function makeSensor(feeds,visible){return ({observer,tick})=>{
 if(!feeds.has(observer))feeds.set(observer,new SubjectiveFeed(observer,sensorPolicy));
 return feeds.get(observer).sample(tick,visible.get(observer)??[]);
};}
test('SAPIENTIA construction: local agenda selects material objective and restores observed result',async t=>{
 const h=await load(process.env.HYDROS_OBSERVATION_ROOT,'index.js'),m=await load(process.env.MORPHOS_OBSERVATION_ROOT,'src/index.js'),bridge=connectPhysicalObservation(h,m);
 const reg=new h.HydrosMaterials();for(const [id,density] of [['soil',2000],['water',1000],['rock',2000]])reg.registerSubstance({id,revision:1,properties:{density:{value:density,status:'estimated',source:'test'}},provenance:{kind:'test',source:'test'}});
 const registry=reg.snapshot();registry.entries=registry.entries.map(e=>e.id==='soil'?{...e,properties:{...e.properties,young:{value:2000,lower:2000,upper:2000,status:'estimated',source:'test'},ruptureStress:{value:1000,lower:1000,upper:1000,status:'estimated',source:'test'}}}:e);
 const v=[0,0,0],slot=(id,kind,positionM,grams,porosity=0)=>({id,kind,positionM,grams,porosity,areaM2:1,capacityM3:1}),body=id=>({id,velocityMps:v,angularMomentum:v,orientation:[1,0,0,0],shape:{kind:'box',halfM:[.05,.05,.05]},friction:.5,restitution:0}),actor=id=>({id,positionM:v,reachM:2,forceN:1000,gripN:2000,gripFriction:.5,torqueNm:100,workUJ:1e10});
 const initial=h.physicalWorldPort.create({matter:{registry,materials:['soil','water','rock'].map(id=>({ref:{id,revision:1},latentUJPerG:id==='water'?2000000000:null})),slots:[
 slot('soil','bed',[-1,0,0],[[10000,0,0],v,v],.5),slot('water','vessel',[-1,0,0],[v,[0,10000,0],v]),slot('mix','bulk',[0,0,0],[v,v,v],.3),
 slot('joint-ab','bulk',[0,.1,0],[v,v,v],.3),slot('joint-ac','bulk',[0,.2,0],[v,v,v],.3),
 slot('a','bulk',[0,.15-1e-10,0],[v,v,[2000,0,0]]),slot('b','bulk',[0,.05,0],[v,v,[2000,0,0]]),slot('c','bulk',[0,.25-2e-10,0],[v,v,[2000,0,0]])],
 actors:[actor('demo'),actor('learner')],heatUJ:1e13,gravityMps2:0,handlingUJPerG:10,excavationUJPerG:100,compactionPa:100},bodies:['a','b','c'].map(body),supports:[]});
 const scope='world:construction',observer='construction:human:2',demonstrator='construction:human:1',unexposed='construction:human:3';
 let world=new CoupledPhysicalObservationWorld(bridge,{scope,state:initial});
 const prepare=(id,operation)=>world.step({id,kind:'matter',expectedRevision:world.nativeState().revision,operation:{actor:'demo',...operation}});
 // Native physical preparation is an explicit scenario setup, not an invented ZETA recipe.
 prepare('soil-transfer',{kind:'excavate',from:'soil',to:'mix',constituent:0,phase:'solid',grams:1000});
 prepare('water-transfer',{kind:'mix',from:'water',to:'mix',constituent:1,phase:'liquid',grams:500});
 for(const to of ['joint-ab','joint-ac'])prepare('prepare-'+to,{kind:'transfer-mixture',from:'mix',to,grams:600});
 assert.equal(closedMatterBalance(initial,world.nativeState()).conserved,true);
 const visible=new Map(),feeds=new Map();
 let z=new PerceptioSession(new ZetaGameBridge({worldId:'construction',config:{biology:'vita-v1',seed:27,width:3,height:3,initialPopulation:24,maxPopulation:80,maxTicks:2048}}),makeSensor(feeds,visible));
 const tick=()=>z.publicView().tick,exists=r=>z.publicView().individuals.some(x=>x.id===r.key);
 const cap={capability:'material.bond',contractVersion:'1.0.0',unit:'link',frame:'world'};
 async function open(journalStore,fs=feeds){
  const p=bondProvider({provider:'hydros',world,currentTick:tick,actorBinding:r=>exists(r)?r.key===observer?'learner':r.key===demonstrator?'demo':null:null,law});
  return UniversalRuntime.open({scope,readBarrier:tick,journalStore,providers:[
   {id:'zeta',version:'1.27.0',offers:[],resolve:r=>r.kind==='human'&&r.generation===0&&exists(r)?r:null},
   {id:'hydros',version:'1.0.0',offers:[p.offer],resolve:p.resolve,execute:p.execute,reconcile:p.reconcile}],
   checkpointPorts:[
    {id:'feeds',version:'1.0.0',capture:()=>[...fs.values()].map(f=>f.snapshot()),validate:(s,b)=>Array.isArray(s)&&s.every(f=>f.tick<=b),restore:s=>new Map(s.map(f=>[f.observer,SubjectiveFeed.restore(f,sensorPolicy)]))},
    {id:'zeta',version:'1.27.0',capture:()=>z.checkpoint(),validate:(s,b)=>s.tick===b,restore:(s,prior)=>PerceptioSession.restore(s,x=>ZetaGameBridge.restore(x),makeSensor(prior.get('feeds'),visible))},
    {id:'hydros',version:'1.0.0',capture:()=>h.physicalWorldPort.checkpoint(world.nativeState()),validate:s=>!!h.physicalWorldPort.restore(s),restore:s=>new CoupledPhysicalObservationWorld(bridge,{scope,state:h.physicalWorldPort.restore(s)})}
   ]});
 }
 let runtime=await open(store());
 const action={operation:'bond',from:'a',to:'b',amount:1,unit:'link'};
 const count=id=>world.observe().observation.links.filter(l=>!l.broken&&(l.a===id||l.b===id)).length;
 const signals=a=>[{name:'active-links',unit:'link',value:count(a.to),sigma:0},{name:'amount',unit:'link',value:1,sigma:0}];
 const bind=(a,who,linkId)=>({tick:tick(),actor:persistentRef('zeta','human',who),target:persistentRef('hydros','body',a.from),capability:cap,parameters:{expectedRevision:world.nativeState().revision,otherBody:a.to,materialSlot:'joint-'+a.from+a.to,linkId,areaM2:.005,thicknessM:.001}});
 const observeWitness=phase=>({subject:'local:bond-demo',kind:'witness-'+phase+':bond',signals:signals(action)});
 visible.set(observer,[observeWitness('action')]);await runtime.advance(()=>{z.capture();visible.clear();});
 const first=await runtime.submit({...bind(action,demonstrator,'bond-ab'),id:'native-demo'});assert.equal(first.status,'confirmed');assert.ok(first.data.nativeReceipt.result.breakForceN>0);
 await runtime.advance(()=>z.step(1));visible.set(observer,[observeWitness('outcome')]);
 const context=()=>({operations:['bond'],sites:['a','b','c'].map(id=>({id,reachable:true,value:count(id),sigma:0,destination:id!=='a',capacity:2}))});
 const round=await runtime.advance(()=>{const r=z.sapientRound(({observer:id})=>id===observer?[{objective:goal,context:context(),demonstrations:[{action,actionId:'sense:1',outcomeId:'sense:2'}]}]:id===unexposed?[{objective:goal,context:context()}]:null);visible.clear();return r;});
 const d=round.decisions.find(x=>x.observer===observer);assert.equal(d.status,'proposed');assert.equal(d.agenda,'selected');assert.equal(d.objective.metric,'active-links');assert.equal(d.goal.target,'c');assert.equal(d.intent.action.to,'c');assert.equal(round.decisions.find(x=>x.observer===unexposed).status,'explore');
 const p=d.intent,measurement=({action})=>signals(action);
 const beforeEvent=await runtime.advance(()=>z.captureMaterialObservation(observer,goal,p.sequence,'action',measurement));
 const result=await dispatchAgency(runtime,z,goal,observer,i=>bind(i.action,observer,'bond-ac'));assert.equal(result.status,'confirmed');assert.ok(result.data.nativeReceipt.result.breakForceN>0);
 assert.equal(world.observe().projection.assemblies[0].bodyIds.length,3);assert.equal(world.observe().projection.assemblies[0].rigidAssembly,false);assert.equal(count('c'),1);
 assert.equal(z.inventionKnowledge(observer,goal).some(k=>k.action.to==='c'),false);
 const physical=world.nativeState(),cognitive=z.checkpoint(),projection=world.observe(),archive=await runtime.capture();
 const dir=mkdtempSync(join(tmpdir(),'construction-')),path=join(dir,'archive.json');let disk=openFileJournal(path);t.after(()=>{disk.close();rmSync(dir,{recursive:true,force:true});});
 await runtime.save(disk);disk.close();disk=openFileJournal(path);assertExact(disk.load(),archive);
 const staged=runtime.stageArchive(disk.load()).instances;z=staged.get('zeta');world=staged.get('hydros');
 assertExact(z.checkpoint(),cognitive);assertExact(world.nativeState(),physical);assertExact(world.observe(),projection);
 runtime=await open(store(staged.get('universal-journal')),staged.get('feeds'));
 assert.equal((await recoverAgency(runtime,z,goal,observer)).status,'confirmed');assertExact(world.nativeState(),physical);
 await runtime.advance(()=>{z.advanceSapience();z.capture();});
 const afterEvent=await runtime.advance(()=>z.captureMaterialObservation(observer,goal,p.sequence,'outcome',measurement));
 const settled=await runtime.advance(()=>z.materialOutcome(observer,goal,{action:p.action,actionId:beforeEvent.id,outcomeId:afterEvent.id}));
 assert.equal(settled.status,'observed-complete');assert.equal(z.inventionKnowledge(observer,goal).find(k=>k.action.to==='c').status,'observed-benefit');assert.deepEqual(z.inventionKnowledge(unexposed,goal),[]);
 assert.equal(closedMatterBalance(initial,world.nativeState()).conserved,true);assertExact(world.nativeState(),physical);
});

import {ZetaEngine} from '../../../ZETA/src/index.js';
import {EventMemory} from '../../../ZETA/src/perceptio-events.mjs';
test('SAPIENTIA routes locally perceived targets using native HYDROS NATURA, with exact continuation',async()=>{
 const h=await load(process.env.HYDROS_OBSERVATION_ROOT,'index.js');
 const np=h.naturaPort,port={version:h.HYDROS_PORT_VERSION,implementationVersion:h.HYDROS_VERSION,SOLIDS:h.SOLIDS,DESIGN_SPACE:h.DESIGN_SPACE,PROBE_HEAT_J:h.PROBE_HEAT_J,REFERENCE_FLUID:h.REFERENCE_FLUID,normalizeDesign:h.normalizeDesign,designId:h.designId,designInputs:h.designInputs,evaluateDesign:h.evaluateDesign,probeFluid:h.probeFluid,validateFluid:h.validateFluid,createMatter:x=>new h.HydrosMatter(x),restoreMatter:(x,s)=>h.HydrosMatter.restore(x,s),metabolism:h.metabolicPort,biosphere:h.biospherePort,natura:np,wildlife:h.wildlifePort,portableFood:h.portableFoodPort,edibleTissue:h.edibleTissuePort,kinesis:h.kinesisPort};
 let moved=0;for(const seed of [27,91]){
  const cfg={biology:'vita-v1',fauna:'fauna-v1',physiology:'physiologia-v1',metabolism:'metabolismos-v1',biosphere:'biosphera-v1',natura:'natura-v2',seed,width:3,height:3,initialPopulation:40,maxPopulation:80,maxTicks:256},worldId='route:'+seed;
  const e=new ZetaEngine(cfg,{physicsPort:port});for(const a of e.state.agents){a.energy=90;a.vita.hydration=95;a.vita.satiety=95;a.vita.rest=95;}
  const restored=ZetaEngine.restore(e.snapshot(),{physicsPort:port});
  for(let n=0;n<4;n++){
   const tick=e.state.tick,histories=[],materialRoutes=[],positions=new Map();
   for(const a of e.state.agents){const from=a.natura.position,position=[[1,0],[-1,0],[0,1],[0,-1]].map(([x,z])=>({x:from.x+x,z:from.z+z})).find(p=>np.path(e.config,from,p,1.8).accepted);if(!position)continue;
    const observer=worldId+':human:'+a.id,subject='local-marker',feed=new SubjectiveFeed(observer,x=>x,{version:2}),mem=new EventMemory(observer,()=>true),rows=feed.sample(tick,[{subject,kind:'site-position:natura-world',signals:[{name:'x',unit:'m',value:position.x,sigma:0},{name:'z',unit:'m',value:position.z,sigma:0}]}]);for(const r of rows)mem.ingest(r);
    histories.push(mem.snapshot());materialRoutes.push({observer,subject:'agency:1:1',target:subject,eventId:rows[0].id});positions.set(observer,{from,position,age:a.age});}
   const input={worldId,histories,materialRoutes},before=e.snapshot(),bad=structuredClone(input);if(bad.materialRoutes.length){bad.materialRoutes[0].eventId='absent';assert.throws(()=>e.stepWithExperiments(bad));assertExact(e.snapshot(),before);}
   const result=e.stepWithExperiments(input),again=restored.stepWithExperiments(input);assertExact(result,again);assertExact(e.snapshot(),restored.snapshot());
   for(const r of result.materialRoutes??[]){const p=positions.get(r.observer);assertExact(r.from,p.from);assertExact(r.to,np.move(e.config,p.from,p.position,1.8*Math.min(1,.4+.6*(p.age+1)/18)));if(r.status==='moved'){moved++;assert.ok(r.distanceM>0&&r.distanceM<=1.80000001);assert.ok(np.path(e.config,r.from,r.to,1.8).accepted);}}
   assert.ok(e.assertInvariants());
  }
 }
 assert.ok(moved>0);console.log('SAPIENTIA_NATIVE_ROUTES '+JSON.stringify({seeds:[27,91],moved}));
});

import {SapientiaDriver} from '../../adapters/zeta/sapientia-driver.mjs';
import {materialProvider} from '../../adapters/transactio/material-provider.mjs';
test('SAPIENTIA driver: raw soil and water, observed mixture deposition and resumed learning',async()=>{
 const h=await load(process.env.HYDROS_OBSERVATION_ROOT,'index.js'),m=await load(process.env.MORPHOS_OBSERVATION_ROOT,'src/index.js'),bridge=connectPhysicalObservation(h,m),reg=new h.HydrosMaterials();
 for(const [id,density] of [['soil',2000],['water',1000]])reg.registerSubstance({id,revision:1,properties:{density:{value:density,status:'estimated',source:'test'}},provenance:{kind:'test',source:'test'}});
 const v=[0,0,0],slot=(id,kind,positionM,grams)=>({id,kind,positionM,grams,porosity:.3,areaM2:1,capacityM3:1});
 const initial=h.physicalWorldPort.create({matter:{registry:reg.snapshot(),materials:[{ref:{id:'soil',revision:1},latentUJPerG:null},{ref:{id:'water',revision:1},latentUJPerG:2000000000}],slots:[slot('soil','bed',[-1,0,0],[[400,0,0],v]),slot('water','vessel',[-1,0,0],[v,[0,400,0]]),slot('mix','bulk',[0,0,0],[v,v]),slot('deposit','bulk',[.5,0,0],[v,v])],actors:[{id:'learner',positionM:v,reachM:2,forceN:1000,gripN:2000,gripFriction:.5,torqueNm:100,workUJ:1e10}],heatUJ:1e13,gravityMps2:0,handlingUJPerG:10,excavationUJPerG:100,compactionPa:100},bodies:[],supports:[]});
 const scope='world:raw-materials';let world=new CoupledPhysicalObservationWorld(bridge,{scope,state:initial});
 const b=new ZetaGameBridge({worldId:'raw',config:{biology:'vita-v1',seed:27,width:3,height:3,initialPopulation:40,maxPopulation:80,maxTicks:256}});
 const p=b.privateMaterialPolicies().find(x=>x.explore),observer=p.id;
 const goals={soil:{metric:'soil-g',unit:'g'},water:{metric:'water-g',unit:'g'},mixture:{metric:'mixture-g',unit:'g'}};
 const grams=(id,i)=>world.nativeState().matter.slots.find(s=>s.id===id).grams[i].reduce((x,y)=>x+y,0),total=id=>grams(id,0)+grams(id,1);
 function frames(){const f=(objective,from,to,operation,value,capacity,stock)=>({objective,context:{operations:[operation],sites:[{id:from,value:stock,sigma:0,reachable:true,destination:false},{id:to,value,sigma:0,reachable:true,destination:true,capacity}]}});
  const rows=[f(goals.soil,'soil','mix','excavate',grams('mix',0),100,grams('soil',0)),f(goals.water,'water','mix','mix',grams('mix',1),100,grams('water',1))];
  if(grams('mix',0)>0&&grams('mix',1)>0)rows.push(f(goals.mixture,'mix','deposit','transfer-mixture',total('deposit'),50,total('mix')));
  // Measurements reflect the current stocks, not a phase counter or a prescribed order.
  return rows.filter(x=>x.context.sites[1].value<=x.context.sites[1].capacity);
 }
 const policy=x=>x;let feeds=new Map();
 function sensor(fs){return ({observer:id,tick})=>{if(!fs.has(id))fs.set(id,new SubjectiveFeed(id,policy,{version:2}));const rows=id===observer?frames().flatMap(f=>{const [source,dest]=f.context.sites;return dest.value<dest.capacity&&source.value>=4?[{subject:source.id,kind:'affordance:'+f.context.operations[0],signals:[{name:'available-amount',unit:'g',value:source.value,sigma:0}]}]:[];}):[];return fs.get(id).sample(tick,rows);};}
 let z=new PerceptioSession(b,sensor(feeds)),runtime;
 const tick=()=>z.publicView().tick,exists=r=>z.publicView().individuals.some(x=>x.id===r.key),cap={capability:'material.transfer',contractVersion:'1.0.0',unit:'g',frame:'world'};
 async function open(journalStore,fs){
  const physical=materialProvider({provider:'hydros',world,currentTick:tick,actorBinding:r=>r.key===observer&&exists(r)?'learner':null});
  return UniversalRuntime.open({scope,readBarrier:tick,journalStore,providers:[{id:'zeta',version:'1.27.0',offers:[],resolve:r=>r.kind==='human'&&r.generation===0&&exists(r)?r:null},{id:'hydros',version:'1.0.0',offers:[physical.offer],resolve:physical.resolve,execute:physical.execute,reconcile:physical.reconcile}],checkpointPorts:[
   {id:'feeds',version:'2.0.0',capture:()=>[...fs.values()].map(f=>f.snapshot()),validate:(s,b)=>Array.isArray(s)&&s.every(f=>f.version===2&&f.tick<=b),restore:s=>new Map(s.map(f=>[f.observer,SubjectiveFeed.restore(f,policy)]))},
   {id:'zeta',version:'1.27.0',capture:()=>z.checkpoint(),validate:(s,b)=>s.tick===b,restore:(s,prior)=>PerceptioSession.restore(s,x=>ZetaGameBridge.restore(x),sensor(prior.get('feeds')))},
   {id:'hydros',version:'1.0.0',capture:()=>h.physicalWorldPort.checkpoint(world.nativeState()),validate:s=>!!h.physicalWorldPort.restore(s),restore:s=>new CoupledPhysicalObservationWorld(bridge,{scope,state:h.physicalWorldPort.restore(s)})}]});
 }
 const ports={readLocal:({observer:id})=>id===observer?frames():null,
  bind:({action:a,tick,observer})=>({tick,actor:persistentRef('zeta','human',observer),target:persistentRef('hydros','slot',a.from),capability:cap,parameters:{expectedRevision:world.nativeState().revision,operation:{kind:a.operation,actor:'learner',from:a.from,to:a.to,grams:a.amount,...(a.operation==='transfer-mixture'?{}:a.operation==='excavate'?{constituent:0,phase:'solid'}:{constituent:1,phase:'liquid'})}}}),
  measure:({observer,subject,action:a,phase,objective})=>{const value=objective.metric==='soil-g'?grams(a.to,0):objective.metric==='water-g'?grams(a.to,1):total(a.to);const first=phase==='outcome'?z.privateHistory(observer)?.rows.find(r=>r.id===subject+':action')?.signals.find(s=>s.name===objective.metric)?.value:null;return [{name:objective.metric,unit:'g',value,sigma:0},{name:'amount',unit:'g',value:phase==='action'?a.amount:value-first,sigma:0}];}};
 runtime=await open(store(),feeds);let driver=new SapientiaDriver(runtime,z,ports),restored=false,complete=false;
 for(let n=0;n<40&&!complete;n++){
  const r=await driver.cycle();assert.equal(closedMatterBalance(initial,world.nativeState()).conserved,true);
  if(!restored&&r.dispatches.some(d=>d.status==='confirmed')){
   const archive=await runtime.capture(),staged=runtime.stageArchive(archive).instances,old=world.nativeState(),cognitive=z.checkpoint();
   z=staged.get('zeta');world=staged.get('hydros');feeds=staged.get('feeds');assertExact(world.nativeState(),old);assertExact(z.checkpoint(),cognitive);runtime=await open(store(staged.get('universal-journal')),feeds);driver=new SapientiaDriver(runtime,z,ports);restored=true;
  }
  complete=z.inventionKnowledge(observer,goals.mixture).some(k=>k.self>0);
 }
 assert.equal(restored,true);assert.equal(complete,true);assert.ok(total('deposit')>=50);assert.ok(grams('deposit',0)>0&&grams('deposit',1)>0);assert.ok(z.inventionKnowledge(observer,goals.soil).some(k=>k.self>0));assert.ok(z.inventionKnowledge(observer,goals.water).some(k=>k.self>0));
 const commands=world.nativeState().journal.map(r=>JSON.parse(r.command).operation.kind);for(const op of ['excavate','mix','transfer-mixture'])assert.ok(commands.includes(op));
 console.log('SAPIENTIA_RAW_CHAIN '+JSON.stringify({tick:tick(),depositG:total('deposit'),revision:world.nativeState().revision,commands}));
});
