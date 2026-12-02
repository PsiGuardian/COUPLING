import test from 'node:test';import assert from 'node:assert/strict';import {mkdtemp,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';
import * as hydros from '../../../HYDROS-INS/index.js';import * as morphos from '../../../MORPHOS-INS/src/index.js';
import {InstrumentExecution} from '../../adapters/zeta/executio.mjs';import {NativeFabricationTransactions,nativeFabricationAuthorityDigest as hash} from '../../adapters/zeta/native-fabrication-transaction.mjs';import {FabricationFileAuthority} from '../../adapters/zeta/fabrication-authority-file.mjs';
import {Realisatio} from '../../adapters/zeta/realisatio.mjs';import {FabricatioDriver} from '../../adapters/zeta/fabricatio-driver.mjs';import {UniversalRuntime} from '../../src/universalis.mjs';
import {PerceptioSession} from '../../../ZETA/src/perceptio-session.mjs';import {ZetaGameBridge} from '../../../ZETA/src/game-bridge.js';import {explorationAffordanceEvent} from '../../../ZETA/src/exploratio.mjs';
test('PRAXIS native interrupted activity: budget refusal, pause, restore, fresh observation, retry and completion',async t=>{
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

 const pins={hydros:'98acdc6bae5bc34026fb39d9bbc672100f8b87ca',morphos:'2e48bb9dd5bee2f031172d2ff4db01af9d6e14b0'},A='w:human:1';
 const sensor=({observer,tick})=>observer===A?['b','blank'].map(subject=>explorationAffordanceEvent({id:'af-'+subject+'-'+tick,observer,tick,subject,operation:'access',parameter:'reach',unit:'boolean',min:1,nominal:1,max:1})):[],config={biology:'vita-v1',seed:27,width:3,height:3,initialPopulation:24,maxPopulation:80,maxTicks:2048};
 let session=new PerceptioSession(new ZetaGameBridge({worldId:'w',config}),sensor);session.capture();
 const dir=await mkdtemp(join(tmpdir(),'praxis-'));t.after(()=>rm(dir,{recursive:true,force:true}));const file=join(dir,'world.json'),initial={version:1,scope:'w',checkpoint:baseline,records:[]};
 let authority=await FabricationFileAuthority.open(file,initial),journal={version:1,entries:[]},tx,driver;
 const bindActor=()=> 'agent',selectionPolicy=()=>({willingness:1,draw:0}),configuration=()=>({observer:A,tick:session.publicView().tick,instrumentBodyId:'b',targetBodyId:'blank',evidenceId:'local-config',geometry:morphos.describeInstrumentContacts('w',o.world(s,{includeContacts:true}),protocol).geometry,materialDigest:hash(s.matter.materials),providerDigest:hash(pins),grip:protocol.grip,cut:protocol.cut});
 async function setup(){
  tx=new NativeFabricationTransactions({hydros,authority,bindActor,authorize:()=>true,authorizeReservation:()=>true,authorizePraxis:()=>true,pin:pins.hydros});
  const execution=new InstrumentExecution({transactions:tx,hydros,morphos,pins,bindActor,readConfigurations:()=>[configuration()],selectionPolicy}),real=new Realisatio({transactions:tx,hydros,projectPhysicalWorld:morphos.projectPhysicalWorld,observeLocally:()=>true});
  const runtime=await UniversalRuntime.open({scope:'w',readBarrier:()=>session.publicView().tick,journalStore:{load:()=>structuredClone(journal),commit:x=>{journal=structuredClone(x);}},providers:[{id:'zeta',version:'1.28.0',offers:[],resolve:r=>r}]});
  driver=new FabricatioDriver(runtime,session,{round(){}},{readLocal:()=>null,bind:()=>null,measure:()=>null,nativeFabrication:tx,realisatio:real,executio:execution});
 }
 await setup();const tick=()=>session.publicView().tick,common=()=>({scope:'w',observer:A,tick:tick(),expectedRevision:s.revision}),event=(kind,id)=>({...common(),kind,id,activityId:'work'});
 assert.equal((await driver.changePraxis({...event('start','start'),maxAttempts:2,maxWorkUJ:100000})).status,'recorded');
 const lease={...common(),id:'lease',kind:'reserve',expiresTick:tick()+8,resources:[{slotId:'b',massG:2000},{slotId:'blank',massG:2000}]};assert.equal((await driver.changeFabricationReservation(lease)).status,'reserved');
 const request=(attempt,cursor,maxWorkUJ)=>({...common(),id:'prx-work-'+attempt,leaseId:'lease',newBodyId:'fragment',maxWorkUJ,hypothesisDigest:hash(session.instrumentaProposal(A,[configuration()],selectionPolicy())),praxis:{activityId:'work',cursor,attempt}});
 const first=await driver.executeInstrument(request(0,1,20000));assert.equal(first.status,'refused',first.reason);assert.equal((await tx.praxisHistory())[0].spentUJ,0);assert.deepEqual((await authority.load()).checkpoint,baseline);
 assert.equal((await driver.changePraxis(event('pause','pause'))).status,'recorded');
 assert.equal((await driver.executeInstrument(request(1,2,100000))).status,'refused-admission');
 session.step();session.capture();const saved=session.checkpoint();session=PerceptioSession.restore(saved,x=>ZetaGameBridge.restore(x),sensor);authority=await FabricationFileAuthority.open(file);await setup();
 assert.equal((await tx.praxisHistory())[0].status,'paused');assert.equal((await driver.changePraxis(event('resume','resume'))).status,'recorded');
 assert.equal((await driver.executeInstrument(request(1,3,100001))).status,'refused-admission');
 const q2=request(1,3,100000),second=await driver.executeInstrument(q2);assert.equal(second.status,'committed',second.reason);assert.deepEqual(await driver.executeInstrument(q2),second);
 const a=(await tx.praxisHistory())[0];assert.equal(a.status,'completed');assert.equal(a.attempts.length,2);assert.ok(a.spentUJ>=40050&&a.spentUJ<=40051);assert.equal(a.remainingUJ,100000-a.spentUJ);
 const revision=v.restore((await authority.load()).checkpoint).revision;
 assert.equal((await driver.changePraxis({...event('pause','terminal-pause'),expectedRevision:revision})).status,'refused-admission');
 assert.equal((await driver.changeFabricationReservation({...common(),expectedRevision:revision,id:'release',kind:'release',leaseId:'lease'})).status,'released');
 assert.equal(session.physicalFabricationReport(A).length,2);assert.deepEqual(v.audit(v.restore((await authority.load()).checkpoint)).constituentG,v.audit(s).constituentG);
});
