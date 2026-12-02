import test from 'node:test';import assert from 'node:assert/strict';
import * as hydros from '../../../HYDROS-INS/index.js';
import * as morphos from '../../../MORPHOS-INS/src/index.js';
import {InstrumentExperiments} from '../../adapters/zeta/ins-c24.mjs';
import {FabricatioDriver} from '../../adapters/zeta/fabricatio-driver.mjs';
import {UniversalRuntime} from '../../src/universalis.mjs';
import {PerceptioSession} from '../../../ZETA/src/perceptio-session.mjs';import {ZetaGameBridge} from '../../../ZETA/src/game-bridge.js';
test('INS-C24 native replay: strong instrument, weak instrument, refusal, private restoration',async()=>{
 const provider=hydros,{HydrosMaterials,cinematicaPhysicalWorldPort:v,physicalObservationPortV5:o}=provider;
 const reg=new HydrosMaterials();for(const [id,density] of [['soil',2000],['water',1000],['rock',2000]])reg.registerSubstance({id,revision:1,properties:{density:{value:density,status:'estimated',source:'synthetic'}},provenance:{kind:'test',source:'synthetic'}});
const z=[0,0,0],q=[1,0,0,0],b=id=>({id,velocityMps:z,angularMomentum:z,orientation:q,shape:{kind:'box',halfM:[.05,.05,.05]},friction:.5,restitution:0});
const slot=(id,kind,positionM,grams,porosity=0)=>({id,kind,positionM,grams,porosity,areaM2:1,capacityM3:1});
const cfg=g=>({matter:{registry:reg.snapshot(),materials:['soil','water','rock'].map(id=>({ref:{id,revision:1},latentUJPerG:id==='water'?2000000000:null})),slots:[slot('soil','bed',[-1,0,0],[[10000,0,0],z,z],.5),slot('water','vessel',[-1,0,0],[z,[0,10000,0],z]),slot('mix','bulk',[0,0,0],[z,z,z],.3),slot('joint','bulk',[0,.1,0],[z,z,z],.3),slot('a','bulk',[-.5,.05,0],[z,z,[2000,0,0]]),slot('b','bulk',[.5,.05,0],[z,z,[2000,0,0]])],actors:[{id:'agent',positionM:[0,0,0],reachM:2,forceN:1000,gripN:2000,gripFriction:.5,torqueNm:100,workUJ:1e10}],heatUJ:1e13,gravityMps2:g,handlingUJPerG:10,excavationUJPerG:100,compactionPa:100},bodies:[b('a'),b('b')],supports:[{...b('floor'),positionM:[0,-.05,0],massKg:1,shape:{kind:'box',halfM:[2,.05,2]}}]});

 const make=(toolStrength=2000)=>{
  const c=cfg(0);c.supports=[];
  c.matter.registry.entries=c.matter.registry.entries.map(e=>['soil','rock'].includes(e.id)?{...e,properties:{...e.properties,young:{value:100000,lower:100000,upper:100000,status:'estimated',source:'synthetic'},ruptureStress:{value:e.id==='soil'?1000:toolStrength,lower:e.id==='soil'?1000:toolStrength,upper:e.id==='soil'?1000:toolStrength,status:'estimated',source:'synthetic'}}}:e);
  c.matter.slots.find(x=>x.id==='a').positionM=[0,.2,0];c.matter.slots.find(x=>x.id==='b').positionM=[0,.1,0];c.matter.actors[0].positionM=[0,.2,0];c.actorBindings=[{actorId:'agent',bodyId:'a'}];
  c.matter.slots.push({...structuredClone(c.matter.slots.find(x=>x.id==='b')),id:'blank',positionM:[0,0,0],grams:[[2000,0,0],z,z]});
  let s=v.create(c);s=v.step(s,{id:'materialize',kind:'materialize-solid-stock',expectedRevision:0,actor:'agent',slotId:'blank',shape:{kind:'box',halfM:[.05,.05,.05]}}).state;return s;
 };
 const s=make(),baseline=v.checkpoint(s),protocol={namespace:'ins',actorId:'agent',instrumentBodyId:'b',targetBodyId:'blank',newBodyId:'fragment',grip:{manipulatorBody:'a',contactIndices:[0,1,2,3],preloadN:100,maxForceN:100,maxTorqueNm:10,releaseDistanceM:.02},cut:{normalXYZ:[1,0,0],offsetM:0,partitionRatio:{numerator:1,denominator:2},cutAreaM2:.01,processZoneM:.001}};

 const A='w:human:1',B='w:human:2',session=new PerceptioSession(new ZetaGameBridge({worldId:'w',config:{biology:'vita-v1',seed:27,width:3,height:3,initialPopulation:24,maxPopulation:80,maxTicks:2048}}),()=>[]);session.capture();
 const weak=make(500),wb=v.checkpoint(weak),strongRecord=morphos.compareInstrumentedCut(provider,'world',baseline,protocol),weakRecord=morphos.compareInstrumentedCut(provider,'world',wb,protocol);
 let store={version:1,records:[]},journal={version:1,entries:[]},visible=true;
 const sources={strong:{worldId:'world',baseline,protocol,record:strongRecord},weak:{worldId:'world',baseline:wb,protocol,record:weakRecord}};
 const ins=new InstrumentExperiments({hydros,morphos,pins:{hydros:'98acdc6bae5bc34026fb39d9bbc672100f8b87ca',morphos:'2e48bb9dd5bee2f031172d2ff4db01af9d6e14b0'},readExperiment:({id,tick})=>sources[id]?{...sources[id],tick}:null,bindActor:()=> 'agent',observeLocally:()=>visible,store:{load:()=>structuredClone(store),commit:x=>{store=structuredClone(x);}}});
 const runtime=await UniversalRuntime.open({scope:'w',readBarrier:()=>session.publicView().tick,journalStore:{load:()=>structuredClone(journal),commit:x=>{journal=structuredClone(x);}},providers:[{id:'zeta',version:'1.28.0',offers:[],resolve:r=>r}]});
 const driver=new FabricatioDriver(runtime,session,{round(){}},{readLocal:()=>null,bind:()=>null,measure:()=>null,instrumentExperiments:ins});
 const request=id=>({id,observer:A,tick:session.publicView().tick});
 visible=false;assert.equal((await driver.observeInstrumentExperiment(request('strong'))).status,'not-observed');visible=true;
 const a=await driver.observeInstrumentExperiment(request('strong')),weakResult=await driver.observeInstrumentExperiment(request('weak'));
 assert.equal(a.feedback.evidence.instrumented.status,'native-partition-realized-in-sandbox');assert.ok(a.feedback.evidence.instrumented.workSpentUJ>=40050&&a.feedback.evidence.instrumented.workSpentUJ<=40051);assert.equal(weakResult.feedback.evidence.instrumented.workSpentUJ,20000);
 assert.equal(weakResult.feedback.evidence.instrumented.status,'native-refused');assert.equal(a.feedback.evidence.comparison.efficiencyGain,null);
 const report=session.instrumentFunctionReport(A);assert.equal(report.length,2);assert.equal(report.reduce((n,x)=>n+x.realized,0),1);assert.equal(report.reduce((n,x)=>n+x.refused,0),1);assert.deepEqual(session.instrumentFunctionReport(B),[]);
 assert.deepEqual(await driver.observeInstrumentExperiment(request('strong')),a);assert.equal(store.records.length,2);assert.deepEqual(v.checkpoint(s),baseline);assert.deepEqual(v.checkpoint(weak),wb);
 const cp=session.checkpoint(),restored=PerceptioSession.restore(cp,x=>ZetaGameBridge.restore(x),()=>[]);assert.deepEqual(restored.instrumentFunctionReport(A),report);
 store.records[0].evidence.exported.instrumented.workSpentUJ++;await assert.rejects(ins.history(),/provenance/);
});
