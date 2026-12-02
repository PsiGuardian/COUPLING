import test from 'node:test';import assert from 'node:assert/strict';
import {resolve,join} from 'node:path';import {pathToFileURL} from 'node:url';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';
import {ZetaGameBridge} from '../../../ZETA/src/game-bridge.js';
import {PerceptioSession} from '../../../ZETA/src/perceptio-session.mjs';
import {SubjectiveFeed} from '../../src/causalitas.mjs';
import {UniversalRuntime,submitHypothesis} from '../../src/universalis.mjs';
import {persistentRef} from '../../src/contractus-registry.mjs';
import {connectPhysicalObservation} from '../../adapters/hydros/physical-observation.mjs';
import {CoupledPhysicalObservationWorld} from '../../src/physical-observation.mjs';
import {materialProvider} from '../../adapters/transactio/material-provider.mjs';
import {openFileJournal} from '../../adapters/transactio/file-journal.mjs';
import {closedMatterBalance,assertExact} from '../../src/verificatio.mjs';
const store=(s={version:1,entries:[]})=>({load:()=>structuredClone(s),commit:n=>{s=structuredClone(n);}});
const goal={metric:'stored-mass',unit:'g'};
const policy=m=>m;
function makeSensor(feeds,visible){return ({observer,tick})=>{
 if(!feeds.has(observer))feeds.set(observer,new SubjectiveFeed(observer,policy));
 return feeds.get(observer).sample(tick,visible.get(observer)??[]);
};}
const load=(root,file)=>import(pathToFileURL(resolve(root,file)).href);
test('FABER: observed gesture gives rise to a new destination, measured learning and private native archive',async t=>{
 const h=await load(process.env.HYDROS_OBSERVATION_ROOT,'index.js'),m=await load(process.env.MORPHOS_OBSERVATION_ROOT,'src/index.js'),bridge=connectPhysicalObservation(h,m);
 const reg=new h.HydrosMaterials();reg.registerSubstance({id:'soil',revision:1,properties:{density:{value:2000,status:'estimated',source:'test'}},provenance:{kind:'test',source:'test'}});
 const slot=(id,kind,positionM,grams)=>({id,kind,positionM,grams:[[grams,0,0]],porosity:.3,areaM2:1,capacityM3:1});
 const body=id=>({id,positionM:[0,0,0],reachM:2,forceN:1000,gripN:2000,gripFriction:.5,torqueNm:100,workUJ:1e10});
 const initial=h.physicalWorldPort.create({matter:{registry:reg.snapshot(),materials:[{ref:{id:'soil',revision:1},latentUJPerG:null}],slots:[slot('soil','bed',[-1,0,0],10000),slot('mix','bulk',[0,0,0],0),slot('cache','bulk',[.5,0,0],0)],actors:[body('demo'),body('learner')],heatUJ:1e13,gravityMps2:0,handlingUJPerG:10,excavationUJPerG:100,compactionPa:100},bodies:[],supports:[]});
 const scope='world:faber',observer='faber:human:2',demonstrator='faber:human:1',partial='faber:human:3',unexposed='faber:human:4';
 const feeds=new Map(),visible=new Map();
 let z=new PerceptioSession(new ZetaGameBridge({worldId:'faber',config:{biology:'vita-v1',seed:27,width:3,height:3,initialPopulation:24,maxPopulation:80,maxTicks:2048}}),makeSensor(feeds,visible));
 let world=new CoupledPhysicalObservationWorld(bridge,{scope,state:initial});
 const tick=()=>z.publicView().tick,exists=r=>z.publicView().individuals.some(x=>x.id===r.key);
 const makeRuntime=async(journalStore,fs=feeds,vs=visible)=>{
  const p=materialProvider({provider:'hydros',world,currentTick:tick,actorBinding:r=>exists(r)?r.key===observer?'learner':r.key===demonstrator?'demo':null:null});
  return UniversalRuntime.open({scope,readBarrier:tick,journalStore,providers:[
   {id:'zeta',version:'1.26.0',offers:[],resolve:r=>r.kind==='human'&&r.generation===0&&exists(r)?r:null},
   {id:'hydros',version:'1.0.0',offers:[p.offer],resolve:p.resolve,execute:p.execute,reconcile:p.reconcile}],
   checkpointPorts:[
    {id:'feeds',version:'1.0.0',capture:()=>[...fs.values()].map(f=>f.snapshot()),validate:(s,b)=>Array.isArray(s)&&s.every(f=>f.tick<=b),restore:s=>new Map(s.map(f=>[f.observer,SubjectiveFeed.restore(f,policy)]))},
    {id:'zeta',version:'1.26.0',capture:()=>z.checkpoint(),validate:(s,b)=>s.tick===b,restore:(s,prior)=>PerceptioSession.restore(s,x=>ZetaGameBridge.restore(x),makeSensor(prior.get('feeds'),vs))},
    {id:'hydros',version:'1.0.0',capture:()=>h.physicalWorldPort.checkpoint(world.nativeState()),validate:s=>!!h.physicalWorldPort.restore(s),restore:s=>new CoupledPhysicalObservationWorld(bridge,{scope,state:h.physicalWorldPort.restore(s)})}
   ]});
 };
 let runtime=await makeRuntime(store()),serial=0;
 const cap={capability:'material.transfer',contractVersion:'1.0.0',unit:'g',frame:'world'};
 const context={objects:['soil','mix','cache'],operations:['excavate'],target:'cache',curiosity:1,draw:0};
 const action={operation:'excavate',from:'soil',to:'mix',amount:100,unit:'g'};
 const mass=to=>world.nativeState().matter.slots.find(s=>s.id===to).grams[0][0];
 const bind=(a,actor,id)=>({id,tick:tick(),actor:persistentRef('zeta','human',actor),target:persistentRef('hydros','slot',a.from),capability:cap,parameters:{expectedRevision:world.nativeState().revision,operation:{kind:a.operation,actor:actor===observer?'learner':'demo',from:a.from,to:a.to,constituent:0,phase:'solid',grams:a.amount}}});
 const observation=(a,subject,mode,phase)=>({subject,kind:mode+'-'+phase+':'+a.operation,signals:[{name:'stored-mass',unit:'g',value:mass(a.to),sigma:0},{name:'amount',unit:a.unit,value:a.amount,sigma:0}]});
 const capture=async()=>runtime.advance(()=>{z.capture();visible.clear();});
 const step=async()=>runtime.advance(()=>z.step(1));
 async function perform(a,actor,mode,proposal=null,actionOnly=[]){
  const subject='local:trial'+(++serial),id='trial'+serial;
  visible.set(observer,[observation(a,subject,mode,'action')]);for(const x of actionOnly)visible.set(x,[observation(a,subject,'witness','action')]);
  await capture();
  const intent=bind(a,actor,id),before=world.nativeState(),result=proposal?await submitHypothesis(runtime,proposal,{bind:()=>intent}):await runtime.submit(intent);
  assert.equal(result.status,'confirmed');assert.equal(result.data.nativeReceipt.result.grams,a.amount);
  assert.equal(closedMatterBalance(before,world.nativeState()).conserved,true);
  // A native receipt does not change ZETA knowledge. Only admitted measurements do.
  const prior=z.inventionKnowledge(observer,goal);
  await step();visible.set(observer,[observation(a,subject,mode,'outcome')]);await capture();
  assertExact(z.inventionKnowledge(observer,goal),prior);
  const rows=z.privateHistory(observer).rows.filter(r=>r.subject===subject),binding={action:a,actionId:rows[0].id,outcomeId:rows[1].id};
  await runtime.advance(()=>z.learnInvention(observer,goal,binding));await step();
  return intent;
 }
 // No demonstration -> no recipe or object-specific knowledge.
 assert.equal(z.chooseInvention(unexposed,goal,context),null);
 await perform(action,demonstrator,'witness',null,[partial]);
 assert.equal(z.inventionKnowledge(observer,goal)[0].status,'witnessed-hypothesis');
 assert.equal(z.chooseInvention(partial,goal,context),null);
 const incomplete=z.privateHistory(partial).rows.find(r=>r.kind==='witness-action:excavate');
 assert.throws(()=>z.learnInvention(partial,goal,{action,actionId:incomplete.id,outcomeId:'missing'}));
 const proposal=z.chooseInvention(observer,goal,context);
 assert.equal(proposal.origin,'new-destination');assert.equal(proposal.steps[0].to,'cache');
 assert.equal(z.chooseInvention(observer,goal,{...context,objects:['soil','mix']}),null);
 const learned=proposal.steps[0];
 const first=await perform(learned,observer,'self',proposal);
 assert.equal(z.inventionKnowledge(observer,goal).find(g=>g.action.to==='cache').status,'observed-benefit');
 const repeat=z.chooseInvention(observer,goal,{...context,curiosity:0});
 assert.equal(repeat.origin,'reproduce');
 const second=await perform(repeat.steps[0],observer,'self',repeat);
 assert.equal(z.inventionOffer(observer,goal,learned).status,'demonstration-proposal');
 assert.equal(mass('cache'),200);assert.equal(world.nativeState().revision,3);
 assert.equal(z.chooseInvention(unexposed,goal,context),null);assert.equal(z.inventionOffer(unexposed,goal,learned),null);
 assert.equal(Object.hasOwn(z.publicView(),'inventions'),false);
 const before=world.nativeState(),bad={...second,id:'refusal',tick:tick(),parameters:{...second.parameters,expectedRevision:0}};
 assert.equal((await runtime.submit(bad)).status,'refused');assertExact(world.nativeState(),before);
 const checkpoint=z.checkpoint(),physical=world.nativeState(),projected=world.observe(),archive=await runtime.capture();
 const dir=mkdtempSync(join(tmpdir(),'faber-')),path=join(dir,'save.json');let disk=openFileJournal(path);t.after(()=>{disk.close();rmSync(dir,{recursive:true,force:true});});
 await runtime.save(disk);disk.close();disk=openFileJournal(path);assertExact(disk.load(),archive);
 const staged=runtime.stageArchive(disk.load()).instances;
 z=staged.get('zeta');world=staged.get('hydros');
 assertExact(z.checkpoint(),checkpoint);assertExact(world.nativeState(),physical);assertExact(world.observe(),projected);
 runtime=await makeRuntime(store(staged.get('universal-journal')),staged.get('feeds'));
 assert.equal((await runtime.submit(first)).status,'confirmed');assertExact(world.nativeState(),physical);
 assert.equal(z.inventionOffer(observer,goal,learned).status,'demonstration-proposal');
 assert.equal(closedMatterBalance(initial,world.nativeState()).conserved,true);
});
