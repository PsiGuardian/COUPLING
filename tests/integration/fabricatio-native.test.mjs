import test from 'node:test';import assert from 'node:assert/strict';
import * as h from '../../../HYDROS/index.js';
import * as m from '../../../MORPHOS/src/index.js';
import {IntentioTransport} from '../../adapters/zeta/intentio-transport.mjs';
import {FabricatioDriver} from '../../adapters/zeta/fabricatio-driver.mjs';
import {normalizeIntentio,intentioEvent} from '../../../ZETA/src/intentio.mjs';
import {firstWitnessEvent} from '../../../ZETA/src/actio.mjs';
import {PerceptioSession} from '../../../ZETA/src/perceptio-session.mjs';import {ZetaGameBridge} from '../../../ZETA/src/game-bridge.js';
import {UniversalRuntime} from '../../src/universalis.mjs';
import {persistentRef} from '../../src/contractus-registry.mjs';
import {connectPhysicalObservation} from '../../adapters/hydros/physical-observation.mjs';
import {CoupledPhysicalObservationWorld} from '../../src/physical-observation.mjs';
import {materialProvider} from '../../adapters/transactio/material-provider.mjs';
import {closedMatterBalance} from '../../src/verificatio.mjs';
const A='w:human:1',B='w:human:2',goal={metric:'mass',unit:'g'};
const first={operation:'mix',from:'water',to:'cache',amount:20,unit:'g'},second={operation:'transfer-mixture',from:'cache',to:'store',amount:10,unit:'g'};
const signal=(name,unit,value)=>({name,unit,value,sigma:0});
test('FABRICATIO controlled native mixture: unified agenda, two contributors, conservation and durable journal',async()=>{
 const reg=new h.HydrosMaterials();reg.registerSubstance({id:'soil',revision:1,properties:{density:{value:2000,status:'estimated',source:'test'}},provenance:{kind:'test',source:'test'}});
 reg.registerSubstance({id:'water',revision:1,properties:{density:{value:1000,status:'estimated',source:'test'}},provenance:{kind:'test',source:'test'}});
 const slot=(id,kind,x,soil,water)=>({id,kind,positionM:[x,0,0],grams:[[soil,0,0],[0,water,0]],porosity:.3,areaM2:1,capacityM3:1}),actor=id=>({id,positionM:[0,0,0],reachM:2,forceN:1000,gripN:2000,gripFriction:.5,torqueNm:100,workUJ:1e10});
 const initial=h.physicalWorldPort.create({matter:{registry:reg.snapshot(),materials:[{ref:{id:'soil',revision:1},latentUJPerG:null},{ref:{id:'water',revision:1},latentUJPerG:2000000000}],slots:[slot('water','vessel',-1,0,900),slot('cache','bulk',0,100,0),slot('store','bulk',1,0,0)],actors:[actor('a'),actor('b')],heatUJ:1e13,gravityMps2:0,handlingUJPerG:10,excavationUJPerG:100,compactionPa:100},bodies:[],supports:[]});
 const world=new CoupledPhysicalObservationWorld(connectPhysicalObservation(h,m),{scope:'w',state:initial}),mass=id=>world.nativeState().matter.slots.find(x=>x.id===id).grams.flat().reduce((a,b)=>a+b,0);
 const codec={normalizeIntentio,intentioEvent},transport=new IntentioTransport(codec);
 let offer=null,firstCommitted=false;
 const readLocal=({observer})=>[A,B].includes(observer)?[{objective:goal,context:{operations:['mix','transfer-mixture'],sites:['water','cache','store'].map(id=>({id,reachable:true,value:mass(id),sigma:0,destination:id==='store',capacity:2000}))}}]:null;
 function base({observer,tick}){
  if(![A,B].includes(observer))return [];
  const other=observer===A?B:A,rows=[{id:'presence:'+tick,observer,subject:other,kind:'social-presence',tick,signals:[signal('performer-id','native-id',observer===A?2:1)]},...['water','cache','store'].map((subject,i)=>({id:'pos:'+tick+':'+i,observer,subject,kind:'site-position:natura-world',tick,signals:[signal('x','m',i-1),signal('z','m',0)]})),...[[first,'water'],[second,'cache']].map(([a,subject])=>({id:'aff:'+tick+':'+subject,observer,subject,kind:'affordance:'+a.operation,tick,signals:[signal('available-amount','g',mass(subject))]}))];
  if(tick<=3){const phase=tick%2===0?'action':'outcome',i=Math.floor(tick/2);
   for(const [a,mode,teacher] of observer===A?[[first,'self',1],[second,'witness',2]]:[[second,'self',2]]){
    const subject='lesson:'+a.operation+':'+i;
    rows.push({id:subject+':'+phase,observer,subject,kind:mode+'-'+phase+':'+a.operation,tick,signals:[signal('mass','g',mass(a.to)),signal('amount','g',a.amount),signal('performer-id','native-id',teacher)]});
   }
  }
  if(offer&&observer===B&&tick===offer.tick+2)rows.push(firstWitnessEvent(offer,'before',tick,{value:mass('cache'),sigma:0}));
  if(offer&&observer===B&&tick===offer.tick+3&&firstCommitted)rows.push(firstWitnessEvent(offer,'after',tick,{value:mass('cache'),sigma:0}));
  return rows;
 }
 const s=new PerceptioSession(new ZetaGameBridge({worldId:'w',config:{biology:'vita-v1',seed:27,width:3,height:3,initialPopulation:24,maxPopulation:80,maxTicks:2048}}),transport.sensor(base),{limit:256});
 const tick=()=>s.publicView().tick,exists=r=>s.publicView().individuals.some(x=>x.id===r.key),binding=r=>r.key===A?'a':r.key===B?'b':null;
 const provider=materialProvider({provider:'hydros',world,currentTick:tick,actorBinding:binding});
 let journal={version:1,entries:[]};
 const runtime=await UniversalRuntime.open({scope:'w',readBarrier:tick,journalStore:{load:()=>structuredClone(journal),commit:x=>{journal=structuredClone(x);}},providers:[{id:'zeta',version:'1.27.0',offers:[],resolve:r=>exists(r)?r:null},{id:'hydros',version:'1.0.0',offers:[provider.offer],resolve:provider.resolve,execute:provider.execute,reconcile:provider.reconcile}]});
 const bind=(a,observer)=>({tick:tick(),actor:persistentRef('zeta','human',observer),target:persistentRef('hydros','slot',a.from),capability:provider.offer,parameters:{expectedRevision:world.nativeState().revision,operation:{kind:a.operation,actor:binding({key:observer}),from:a.from,to:a.to,...(a.operation==='mix'?{constituent:1,phase:'liquid'}:{}),grams:a.amount}}});
 const measure=({action})=>[signal('mass','g',mass(action.to)),signal('amount',action.unit,action.amount)];
 // Controlled prior practice: real transfers, not granted knowledge.
 for(let t=0;t<=3;t++){
  await runtime.advance(()=>s.capture());
  if(t%2===0){for(const [a,id] of [[first,A],[second,B]])assert.equal((await runtime.submit({...bind(a,id),id:'lesson:'+t+':'+id})).status,'confirmed');}
  else {const i=Math.floor(t/2),episode=action=>({action,actionId:'lesson:'+action.operation+':'+i+':action',outcomeId:'lesson:'+action.operation+':'+i+':outcome'});
   await runtime.advance(()=>{s.learnInvention(A,goal,episode(first));s.learnDemonstration(A,goal,episode(second));s.learnInvention(B,goal,episode(second));});
  }
  if(t<3)await runtime.advance(()=>s.step(1));
 }
 assert.equal(mass('cache'),120);assert.equal(mass('store'),20);
 // Handshake is transported under the same runtime; no forced active agreement.
 const proposed=await runtime.advance(()=>transport.round(s,readLocal));assert.equal(proposed.changed[0].status,'offered');offer=proposed.changed[0].offer;
 await runtime.advance(()=>s.step(1));assert.equal((await runtime.advance(()=>transport.round(s,readLocal))).changed[0].status,'accepted');
 await runtime.advance(()=>s.step(1));
 const driver=new FabricatioDriver(runtime,s,transport,{readLocal,bind:p=>bind(p.action,p.observer),measure});
 const a=await driver.cycle();assert.equal(a.tick,5);assert.equal(a.nextTick,6);
 assert.equal(a.decisions.find(x=>x.observer===B).status,'await-first-observation');assert.equal(a.dispatches.length,1);assert.equal(a.dispatches[0].observer,A);assert.equal(a.dispatches[0].status,'confirmed');
 assert.equal(mass('cache'),140);firstCommitted=true;
 const b=await driver.cycle();assert.equal(b.tick,6);assert.equal(b.nextTick,7);
 assert.equal(b.settlements.find(x=>x.observer===A).status,'observed-complete');
 assert.equal(b.dispatches.length,1);assert.equal(b.dispatches[0].observer,B);assert.equal(b.dispatches[0].status,'confirmed');
 assert.equal(mass('cache'),130);assert.equal(mass('store'),30);
 const c=await driver.cycle();assert.equal(c.settlements.find(x=>x.observer===B).status,'observed-complete');assert.equal(c.dispatches.length,0);
 const state=world.nativeState(),deposit=state.matter.slots.find(x=>x.id==='store');
 assert.ok(deposit.grams[0][0]>0&&deposit.grams[1][1]>0);
 assert.equal(closedMatterBalance(initial,state).conserved,true);assert.equal(state.revision,6);assert.equal(journal.entries.length,6);
 assert.deepEqual(h.physicalWorldPort.restore(h.physicalWorldPort.checkpoint(state)),state);
 const cp=s.checkpoint(),u=PerceptioSession.restore(cp,x=>ZetaGameBridge.restore(x),transport.sensor(base));assert.deepEqual(u.checkpoint(),cp);
 console.log('FABRICATIO_NATIVE '+JSON.stringify({sourceG:mass('water'),intermediateG:mass('cache'),depositG:mass('store'),depositConstituents:deposit.grams,revision:state.revision}));
});

import {ZetaEngine} from '../../../ZETA/src/index.js';
import {EventMemory} from '../../../ZETA/src/perceptio-events.mjs';
test('FABRICATIO native route port: collective subject, current observation, native displacement and exact continuation',()=>{
 const np=h.naturaPort,port={version:h.HYDROS_PORT_VERSION,implementationVersion:h.HYDROS_VERSION,SOLIDS:h.SOLIDS,DESIGN_SPACE:h.DESIGN_SPACE,PROBE_HEAT_J:h.PROBE_HEAT_J,REFERENCE_FLUID:h.REFERENCE_FLUID,normalizeDesign:h.normalizeDesign,designId:h.designId,designInputs:h.designInputs,evaluateDesign:h.evaluateDesign,probeFluid:h.probeFluid,validateFluid:h.validateFluid,createMatter:x=>new h.HydrosMatter(x),restoreMatter:(x,s)=>h.HydrosMatter.restore(x,s),metabolism:h.metabolicPort,biosphere:h.biospherePort,natura:np,wildlife:h.wildlifePort,portableFood:h.portableFoodPort,edibleTissue:h.edibleTissuePort,kinesis:h.kinesisPort};
 let moved=0,blocked=0,submitted=0;
 for(const seed of [27,91]){
  const cfg={biology:'vita-v1',fauna:'fauna-v1',physiology:'physiologia-v1',metabolism:'metabolismos-v1',biosphere:'biosphera-v1',natura:'natura-v2',seed,width:3,height:3,initialPopulation:40,maxPopulation:80,maxTicks:256},worldId='fabricatio-route:'+seed;
  const e=new ZetaEngine(cfg,{physicsPort:port});for(const a of e.state.agents){a.energy=90;a.vita.hydration=95;a.vita.satiety=95;a.vita.rest=95;}
  const restored=ZetaEngine.restore(e.snapshot(),{physicsPort:port});
  for(let n=0;n<4;n++){
   const tick=e.state.tick,histories=[],materialRoutes=[],positions=new Map();
   for(const a of e.state.agents){
    const from=a.natura.position,position=[[1,0],[-1,0],[0,1],[0,-1]].map(([x,z])=>({x:from.x+x,z:from.z+z})).find(p=>np.path(e.config,from,p,1.8).accepted);if(!position)continue;
    const peer=e.state.agents.find(b=>b.id!==a.id);if(!peer)continue;
    const observer=worldId+':human:'+a.id,subject='local-marker',m=new EventMemory(observer,()=>true),event={id:'pos:'+tick,observer,subject,kind:'site-position:natura-world',tick,signals:[signal('x','m',position.x),signal('z','m',position.z)]};
    m.ingest(event);histories.push(m.snapshot());materialRoutes.push({observer,subject:'intentio:'+tick+':'+a.id+':'+peer.id,target:subject,eventId:event.id});positions.set(observer,{from,position,age:a.age});submitted++;
   }
   const input={worldId,histories,materialRoutes},before=e.snapshot(),bad=structuredClone(input);
   if(bad.materialRoutes.length){bad.materialRoutes[0].eventId='absent';assert.throws(()=>e.stepWithExperiments(bad));assert.deepEqual(e.snapshot(),before);}
   const result=e.stepWithExperiments(input);assert.deepEqual(result,restored.stepWithExperiments(input));assert.deepEqual(e.snapshot(),restored.snapshot());
   for(const r of result.materialRoutes??[]){
    const p=positions.get(r.observer);assert.ok(r.subject.startsWith('intentio:'));assert.deepEqual(r.from,p.from);assert.deepEqual(r.to,np.move(e.config,p.from,p.position,1.8*Math.min(1,.4+.6*(p.age+1)/18)));
    if(r.status==='moved'){moved++;assert.ok(r.distanceM>0&&r.distanceM<=1.80000001);assert.ok(np.path(e.config,r.from,r.to,1.8).accepted);}else blocked++;
   }
   assert.ok(e.assertInvariants());
  }
 }
 assert.ok(moved>0);console.log('FABRICATIO_NATIVE_ROUTES '+JSON.stringify({seeds:[27,91],submitted,moved,blocked}));
});
