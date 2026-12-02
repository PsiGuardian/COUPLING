import test from 'node:test';import assert from 'node:assert/strict';
import * as h from '../../../HYDROS/index.js';
import * as m from '../../../MORPHOS/src/index.js';
import {IntentioTransport} from '../../adapters/zeta/intentio-transport.mjs';
import {prepareActio,dispatchActio} from '../../adapters/zeta/actio-driver.mjs';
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
const first={operation:'excavate',from:'soil',to:'cache',amount:20,unit:'g'},second={operation:'transfer',from:'cache',to:'store',amount:10,unit:'g'};
const signal=(name,unit,value)=>({name,unit,value,sigma:0});
test('ACTIO native controlled scenario: two observed contributions in sequence, actual HYDROS conservation and durable journal',async()=>{
 const reg=new h.HydrosMaterials();reg.registerSubstance({id:'soil',revision:1,properties:{density:{value:2000,status:'estimated',source:'test'}},provenance:{kind:'test',source:'test'}});
 const slot=(id,kind,x,grams)=>({id,kind,positionM:[x,0,0],grams:[[grams,0,0]],porosity:.3,areaM2:1,capacityM3:1}),actor=id=>({id,positionM:[0,0,0],reachM:2,forceN:1000,gripN:2000,gripFriction:.5,torqueNm:100,workUJ:1e10});
 const initial=h.physicalWorldPort.create({matter:{registry:reg.snapshot(),materials:[{ref:{id:'soil',revision:1},latentUJPerG:null}],slots:[slot('soil','bed',-1,1000),slot('cache','bulk',0,0),slot('store','bulk',1,0)],actors:[actor('a'),actor('b')],heatUJ:1e13,gravityMps2:0,handlingUJPerG:10,excavationUJPerG:100,compactionPa:100},bodies:[],supports:[]});
 const world=new CoupledPhysicalObservationWorld(connectPhysicalObservation(h,m),{scope:'w',state:initial}),mass=id=>world.nativeState().matter.slots.find(x=>x.id===id).grams[0][0];
 const codec={normalizeIntentio,intentioEvent},transport=new IntentioTransport(codec);
 let offer=null,firstCommitted=false;
 const readLocal=({observer})=>[A,B].includes(observer)?[{objective:goal,context:{operations:['excavate','transfer'],sites:['soil','cache','store'].map(id=>({id,reachable:true,value:mass(id),sigma:0,destination:id==='store',capacity:2000}))}}]:null;
 function base({observer,tick}){
  if(![A,B].includes(observer))return [];
  const other=observer===A?B:A,rows=[{id:'presence:'+tick,observer,subject:other,kind:'social-presence',tick,signals:[signal('performer-id','native-id',observer===A?2:1)]},...['soil','cache','store'].map((subject,i)=>({id:'pos:'+tick+':'+i,observer,subject,kind:'site-position:natura-world',tick,signals:[signal('x','m',i-1),signal('z','m',0)]})),...[[first,'soil'],[second,'cache']].map(([a,subject])=>({id:'aff:'+tick+':'+subject,observer,subject,kind:'affordance:'+a.operation,tick,signals:[signal('available-amount','g',mass(subject))]}))];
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
 const bind=(a,observer)=>({tick:tick(),actor:persistentRef('zeta','human',observer),target:persistentRef('hydros','slot',a.from),capability:provider.offer,parameters:{expectedRevision:world.nativeState().revision,operation:{kind:a.operation,actor:binding({key:observer}),from:a.from,to:a.to,constituent:0,phase:'solid',grams:a.amount}}});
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
 assert.equal(mass('cache'),20);assert.equal(mass('store'),20);
 const proposed=await runtime.advance(()=>transport.round(s,readLocal));assert.equal(proposed.changed[0].status,'offered');offer=proposed.changed[0].offer;
 await runtime.advance(()=>s.step(1));assert.equal((await runtime.advance(()=>transport.round(s,readLocal))).changed[0].status,'accepted');
 await runtime.advance(()=>s.step(1));assert.equal((await runtime.advance(()=>transport.round(s,readLocal))).changed[0].status,'active');
 assert.equal((await prepareActio(runtime,s,transport,offer.id,B,readLocal)).status,'await-first-observation');
 const a=await prepareActio(runtime,s,transport,offer.id,A,readLocal);assert.equal(a.status,'proposed');assert.deepEqual(a.intent.action,first);
 const r=await dispatchActio(runtime,s,transport,offer,A,{readLocal,bind:p=>bind(p.action,A),measure});assert.equal(r.status,'confirmed');firstCommitted=true;assert.equal(mass('cache'),40);
 assert.equal((await prepareActio(runtime,s,transport,offer.id,B,readLocal)).status,'await-first-observation');
 await runtime.advance(()=>s.step(1));await runtime.advance(()=>s.capture());
 const settle=(observer,p)=>runtime.advance(()=>{const e=s.captureMaterialObservation(observer,goal,p.sequence,'outcome',measure);return s.materialOutcome(observer,goal,{action:p.action,actionId:p.subject+':action',outcomeId:e.id});});
 assert.equal((await settle(A,a.intent)).status,'observed-complete');
 await runtime.advance(()=>transport.round(s,readLocal));
 assert.equal((await prepareActio(runtime,s,transport,offer.id,A,readLocal)).status,'contribution-consumed');
 const b=await prepareActio(runtime,s,transport,offer.id,B,readLocal);assert.equal(b.status,'proposed');assert.equal(b.evidence.conservativeGain,20);assert.deepEqual(b.intent.action,second);
 assert.equal((await dispatchActio(runtime,s,transport,offer,B,{readLocal,bind:p=>bind(p.action,B),measure})).status,'confirmed');assert.equal(mass('store'),30);
 await runtime.advance(()=>s.step(1));await runtime.advance(()=>s.capture());assert.equal((await settle(B,b.intent)).status,'observed-complete');
 assert.equal(closedMatterBalance(initial,world.nativeState()).conserved,true);assert.equal(world.nativeState().revision,6);
 assert.deepEqual(h.physicalWorldPort.restore(h.physicalWorldPort.checkpoint(world.nativeState())),world.nativeState());
 const cp=s.checkpoint(),u=PerceptioSession.restore(cp,x=>ZetaGameBridge.restore(x),transport.sensor(base));assert.deepEqual(u.checkpoint(),cp);assert.equal(journal.entries.length,6);
});
