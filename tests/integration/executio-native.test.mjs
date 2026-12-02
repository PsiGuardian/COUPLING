import test from 'node:test';import assert from 'node:assert/strict';
import * as hydros from '../../../HYDROS-INS/index.js';import * as morphos from '../../../MORPHOS-INS/src/index.js';
import {InstrumentExecution} from '../../adapters/zeta/executio.mjs';import {NativeFabricationTransactions,nativeFabricationAuthorityDigest as hash} from '../../adapters/zeta/native-fabrication-transaction.mjs';
import {Realisatio} from '../../adapters/zeta/realisatio.mjs';import {FabricatioDriver} from '../../adapters/zeta/fabricatio-driver.mjs';import {UniversalRuntime} from '../../src/universalis.mjs';
import {PerceptioSession} from '../../../ZETA/src/perceptio-session.mjs';import {ZetaGameBridge} from '../../../ZETA/src/game-bridge.js';import {explorationAffordanceEvent} from '../../../ZETA/src/exploratio.mjs';
test('EXECUTIO: native reserved instrument, physical success and atomic constitutive refusal',async()=>{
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

 const pins={hydros:'98acdc6bae5bc34026fb39d9bbc672100f8b87ca',morphos:'2e48bb9dd5bee2f031172d2ff4db01af9d6e14b0'},A='w:human:1',B='w:human:2';
 for(const [strong,world] of [[true,s],[false,make(500)]]){
  const initial=v.checkpoint(world),session=new PerceptioSession(new ZetaGameBridge({worldId:'w',config:{biology:'vita-v1',seed:27,width:3,height:3,initialPopulation:24,maxPopulation:80,maxTicks:2048}}),({observer,tick})=>observer===A?['b','blank'].map(subject=>explorationAffordanceEvent({id:'af-'+subject,observer,tick,subject,operation:'access',parameter:'reach',unit:'boolean',min:1,nominal:1,max:1})):[]);session.capture();
  let stored={version:1,scope:'w',checkpoint:initial,records:[]},journal={version:1,entries:[]};
  const authority={load:()=>structuredClone(stored),compareAndSwap:(digest,next)=>{if(digest!==hash(stored))return false;stored=structuredClone(next);return true;}};
  const bindActor=()=> 'agent',tx=new NativeFabricationTransactions({hydros,authority,bindActor,authorize:()=>true,authorizeReservation:()=>true,pin:pins.hydros});
  const tick=session.publicView().tick,configuration={observer:A,tick,instrumentBodyId:'b',targetBodyId:'blank',evidenceId:'local-config',geometry:morphos.describeInstrumentContacts('w',o.world(world,{includeContacts:true}),protocol).geometry,materialDigest:hash(world.matter.materials),providerDigest:hash(pins),grip:protocol.grip,cut:protocol.cut};
  const selectionPolicy=()=>({willingness:1,draw:0}),execution=new InstrumentExecution({transactions:tx,hydros,morphos,pins,bindActor,readConfigurations:()=>[configuration],selectionPolicy});
  const real=new Realisatio({transactions:tx,hydros,projectPhysicalWorld:morphos.projectPhysicalWorld,observeLocally:()=>true});
  const runtime=await UniversalRuntime.open({scope:'w',readBarrier:()=>session.publicView().tick,journalStore:{load:()=>structuredClone(journal),commit:x=>{journal=structuredClone(x);}},providers:[{id:'zeta',version:'1.28.0',offers:[],resolve:r=>r}]});
  const driver=new FabricatioDriver(runtime,session,{round(){}},{readLocal:()=>null,bind:()=>null,measure:()=>null,nativeFabrication:tx,realisatio:real,executio:execution});
  const selected=session.instrumentaProposal(A,[configuration],selectionPolicy());assert.ok(selected);
  const request={id:'physical-ins',scope:'w',observer:A,tick,expectedRevision:world.revision,leaseId:'lease',newBodyId:'fragment',maxWorkUJ:100000,hypothesisDigest:hash(selected)};
  assert.equal((await driver.executeInstrument(request)).status,'refused-admission');assert.equal(stored.records.length,0);
  const lease={id:'lease',scope:'w',observer:A,tick,expectedRevision:world.revision,kind:'reserve',expiresTick:tick+2,resources:[{slotId:'b',massG:2000},{slotId:'blank',massG:2000}]};
  assert.equal((await driver.changeFabricationReservation(lease)).status,'reserved');
  assert.equal((await driver.executeInstrument({...request,hypothesisDigest:'0'.repeat(64)})).status,'refused-admission');
  const out=await driver.executeInstrument(request);assert.equal(out.status,strong?'committed':'refused',out.reason);assert.equal(out.learning.status,'recorded');
  const feedback=session.physicalFabricationReport(A)[0].experience;assert.equal(feedback.instrument.hypothesisDigest,request.hypothesisDigest);assert.equal(feedback.instrument.fragments.length,strong?2:0);assert.equal(feedback.instrument.constitutive?.admissible??null,strong?true:null);
  assert.deepEqual(session.physicalFabricationReport(B),[]);assert.deepEqual(session.instrumentFunctionReport(A),[]);
  assert.deepEqual(await driver.executeInstrument(request),out);assert.equal(stored.records.length,1);
  const end=v.restore(stored.checkpoint);assert.deepEqual(v.audit(end).constituentG,v.audit(world).constituentG);
  if(strong){assert.equal(end.revision,world.revision+3);assert.ok(out.receipt.workUJ>=40050&&out.receipt.workUJ<=40051);assert.ok(end.mechanics.grips.every(g=>g.status==='released'));}else{assert.deepEqual(stored.checkpoint,initial);assert.equal(feedback.workUJ,0);}
  const release={id:'release',scope:'w',observer:A,tick,expectedRevision:end.revision,kind:'release',leaseId:'lease'};assert.equal((await driver.changeFabricationReservation(release)).status,'released');
  const checkpoint=session.checkpoint(),restored=PerceptioSession.restore(checkpoint,x=>ZetaGameBridge.restore(x),()=>[]);assert.deepEqual(restored.physicalFabricationReport(A),session.physicalFabricationReport(A));
 }
});
