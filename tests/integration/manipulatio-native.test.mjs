import test from 'node:test';import assert from 'node:assert/strict';import * as hydros from '../../../HYDROS-INS/index.js';import {NativeFabricationTransactions,nativeFabricationAuthorityDigest as hash} from '../../adapters/zeta/native-fabrication-transaction.mjs';
import {FabricationFileAuthority} from '../../adapters/zeta/fabrication-authority-file.mjs';import {mkdtemp,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';import {FabricatioDriver} from '../../adapters/zeta/fabricatio-driver.mjs';import {UniversalRuntime} from '../../src/universalis.mjs';import {PerceptioSession} from '../../../ZETA/src/perceptio-session.mjs';import {ZetaGameBridge} from '../../../ZETA/src/game-bridge.js';
const {HydrosMaterials,cinematicaPhysicalWorldPort:v}=hydros;
const reg=new HydrosMaterials();for(const [id,density] of [['soil',2000],['water',1000],['rock',2000]])reg.registerSubstance({id,revision:1,properties:{density:{value:density,status:'estimated',source:'synthetic'}},provenance:{kind:'test',source:'synthetic'}});
const z=[0,0,0],q=[1,0,0,0],b=id=>({id,velocityMps:z,angularMomentum:z,orientation:q,shape:{kind:'box',halfM:[.05,.05,.05]},friction:.5,restitution:0});
const s=(id,kind,positionM,grams,porosity=0)=>({id,kind,positionM,grams,porosity,areaM2:1,capacityM3:1});
const cfg=g=>({matter:{registry:reg.snapshot(),materials:['soil','water','rock'].map(id=>({ref:{id,revision:1},latentUJPerG:id==='water'?2000000000:null})),slots:[s('soil','bed',[-1,0,0],[[10000,0,0],z,z],.5),s('water','vessel',[-1,0,0],[z,[0,10000,0],z]),s('mix','bulk',[0,0,0],[z,z,z],.3),s('joint','bulk',[0,.1,0],[z,z,z],.3),s('a','bulk',[-.5,.05,0],[z,z,[2000,0,0]]),s('b','bulk',[.5,.05,0],[z,z,[2000,0,0]])],actors:[{id:'agent',positionM:[0,0,0],reachM:2,forceN:1000,gripN:2000,gripFriction:.5,torqueNm:100,workUJ:1e10}],heatUJ:1e13,gravityMps2:g,handlingUJPerG:10,excavationUJPerG:100,compactionPa:100},bodies:[b('a'),b('b')],supports:[{...b('floor'),positionM:[0,-.05,0],massKg:1,shape:{kind:'box',halfM:[2,.05,2]}}]});


test('MANIPULATIO funded grasp persists across cycles, disk restore and native release',async t=>{
 const c=cfg(0);c.supports=[];c.matter.slots.find(x=>x.id==='a').positionM=[0,.1,0];c.matter.slots.find(x=>x.id==='b').positionM=[0,0,0];c.matter.actors[0].positionM=[0,.1,0];c.actorBindings=[{actorId:'agent',bodyId:'a'}];
 const state=v.create(c),baseline=v.checkpoint(state),A='w:human:1',B='w:human:2',session=new PerceptioSession(new ZetaGameBridge({worldId:'w',config:{biology:'vita-v1',seed:27,width:3,height:3,initialPopulation:24,maxPopulation:80,maxTicks:2048}}),()=>[]);session.capture();
 const dir=await mkdtemp(join(tmpdir(),'manipulatio-'));t.after(()=>rm(dir,{recursive:true,force:true}));const file=join(dir,'world.json');let authority=await FabricationFileAuthority.open(file,{version:1,scope:'w',checkpoint:baseline,records:[]}),tx,driver,journal={version:1,entries:[]};
 const bindActor=()=> 'agent',ports=()=>({hydros,authority,bindActor,authorize:()=>true,authorizeReservation:()=>true,authorizeManipulation:()=>true,pin:'37e4a1bdaad3f6bb280bfaed5c5e96e294a5e017'});
 async function setup(){tx=new NativeFabricationTransactions(ports());const runtime=await UniversalRuntime.open({scope:'w',readBarrier:()=>session.publicView().tick,journalStore:{load:()=>structuredClone(journal),commit:x=>{journal=structuredClone(x);}},providers:[{id:'zeta',version:'1.28.0',offers:[],resolve:r=>r}]});driver=new FabricatioDriver(runtime,session,{round(){}},{readLocal:()=>null,bind:()=>null,measure:()=>null,nativeFabrication:tx});}
 await setup();const base=(id,kind,revision,maxWorkUJ)=>({id,kind,scope:'w',observer:A,tick:session.publicView().tick,expectedRevision:revision,group:'hold',maxWorkUJ});
 const hold={...base('grasp','hold',0,100000),leaseId:'lease',manipulatorBody:'a',body:'b',contactIndices:[0,1,2,3],preloadN:100,maxForceN:100,maxTorqueNm:10,releaseDistanceM:.02};
 assert.equal((await driver.executeManipulation(hold)).status,'refused-admission');
 assert.equal((await driver.changeFabricationReservation({id:'lease',kind:'reserve',scope:'w',observer:A,tick:0,expectedRevision:0,expiresTick:8,resources:[{slotId:'b',massG:2000}]})).status,'reserved');
 const start=await driver.executeManipulation(hold);assert.equal(start.status,'committed',start.reason);assert.equal(start.measurement.workUJ,20000);assert.ok(start.measurement.grips.every(g=>g.status==='active'));
 for(let i=1;i<=3;i++){
  session.step();session.capture();if(i===2){authority=await FabricationFileAuthority.open(file);await setup();}
  const q={...base('move-'+i,'move',i,100000),durationS:.005,substeps:4,iterations:48,forceN:[0,1,0],torqueNm:z};
  assert.equal((await driver.executeManipulation({...q,observer:B})).status,'refused-admission');
  const out=await driver.executeManipulation(q);assert.equal(out.status,'committed',out.reason);assert.ok(out.measurement.grips.every(g=>g.status==='active'));assert.ok(out.measurement.afterM[1]>out.measurement.beforeM[1]);assert.ok(out.measurement.nativeContactReports.length>0);assert.deepEqual(await driver.executeManipulation(q),out);
 }
 session.step();session.capture();const release=await driver.executeManipulation(base('release','release',4,0));assert.equal(release.status,'committed',release.reason);assert.ok(release.measurement.grips.every(g=>g.status==='released'));
 const end=await tx.inspect(),after=v.restore(end.checkpoint);assert.equal(after.revision,5);assert.deepEqual(v.audit(after).constituentG,v.audit(state).constituentG);assert.equal(v.audit(state).workRemainingUJ-v.audit(after).workRemainingUJ,end.manipulationRecords.reduce((n,r)=>n+r.evidence.result.measurement.workUJ,0));assert.equal(end.manipulationRecords.length,5);
 assert.equal((await driver.changeFabricationReservation({id:'free',kind:'release',scope:'w',observer:A,tick:session.publicView().tick,expectedRevision:5,leaseId:'lease'})).status,'released');
});
