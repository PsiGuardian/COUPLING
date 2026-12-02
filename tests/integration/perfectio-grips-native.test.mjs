import test from 'node:test';import assert from 'node:assert/strict';
import * as h from '../../../HYDROS/index.js';
import * as m from '../../../MORPHOS/src/index.js';
import {configurationEffort} from '../../../ZETA/src/configuratio.mjs';
import {normalizeIntentio,intentioEvent} from '../../../ZETA/src/intentio.mjs';
import {normalizeConfigurationOffer,configurationOfferEvent} from '../../../ZETA/src/configuratio-consent.mjs';
import {PerceptioSession} from '../../../ZETA/src/perceptio-session.mjs';import {ZetaGameBridge} from '../../../ZETA/src/game-bridge.js';
import {IntentioTransport} from '../../adapters/zeta/intentio-transport.mjs';
import {ConstructioCoordinator,configurationTransport,restoreConfigurationTransport} from '../../adapters/zeta/constructio.mjs';
import {PerfectioGrips} from '../../adapters/zeta/perfectio-grips.mjs';
import {FabricatioDriver} from '../../adapters/zeta/fabricatio-driver.mjs';
import {UniversalRuntime} from '../../src/universalis.mjs';
import {connectPhysicalObservation} from '../../adapters/hydros/physical-observation.mjs';
import {CoupledPhysicalObservationWorld} from '../../src/physical-observation.mjs';
import {closedMatterBalance} from '../../src/verificatio.mjs';
const zero=[0,0,0],sig=(name,unit,value)=>({name,unit,value,sigma:0});
const xyz=(prefix,unit,v)=>v.map((x,i)=>sig(prefix+'-'+['x','y','z'][i],unit,x));
const A='w:human:1',B='w:human:2',mc={normalizeIntentio,intentioEvent},gc={normalizeConfigurationOffer,configurationOfferEvent};
test('PERFECTIO native grip lifecycle: perceived agreement, acquisition, replay and controlled withdrawal',async()=>{
 const reg=new h.HydrosMaterials();reg.registerSubstance({id:'rock',revision:1,properties:{density:{value:2000,status:'estimated',source:'test'}},provenance:{kind:'test',source:'test'}});
 const slot=(id,positionM)=>({id,kind:'bulk',positionM,grams:[[2000,0,0]],porosity:0,areaM2:1,capacityM3:1}),body=id=>({id,velocityMps:zero,angularMomentum:zero,orientation:id==='reference'?[Math.cos(.04),0,0,Math.sin(.04)]:[1,0,0,0],shape:{kind:'box',halfM:[.05,.05,.05]},friction:.5,restitution:0}),actor=(id,positionM)=>({id,positionM,reachM:2,forceN:1000,gripN:2000,gripFriction:.5,torqueNm:100,workUJ:1e10});
 const port=h.cinematicaPhysicalWorldPort,initial=port.create({matter:{registry:reg.snapshot(),materials:[{ref:{id:'rock',revision:1},latentUJPerG:null}],slots:[slot('a',[-.1,0,0]),slot('b',[.1,0,0]),slot('object',zero),slot('reference',[0,.15,0])],actors:[actor('aa',[-.1,0,0]),actor('bb',[.1,0,0])],heatUJ:1e13,gravityMps2:0,handlingUJPerG:10,excavationUJPerG:100,compactionPa:100},bodies:['a','b','object','reference'].map(body),supports:[],actorBindings:[{actorId:'aa',bodyId:'a'},{actorId:'bb',bodyId:'b'}]});

 const bridge=connectPhysicalObservation(h,m,{observationVersion:5});
 const initialWorld=new CoupledPhysicalObservationWorld(bridge,{scope:'w',state:initial});
 const rotate=(q,v)=>{const [w,x,y,z]=q,[a,b,c]=v,t=[2*(y*c-z*b),2*(z*a-x*c),2*(x*b-y*a)];return [a+w*t[0]+y*t[2]-z*t[1],b+w*t[1]+z*t[0]-x*t[2],c+w*t[2]+x*t[1]-y*t[0]];};
 const face=(b,n)=>({normal:rotate(b.orientationWXYZ,n),point:b.positionM.map((x,i)=>x+rotate(b.orientationWXYZ,n.map((v,j)=>v*b.shape.halfM[j]))[i])});
 async function setup(state,checkpoint=null){
  const world=new CoupledPhysicalObservationWorld(bridge,{scope:'w',state});
  const material=checkpoint?IntentioTransport.restore(checkpoint.coordinator.material,checkpoint.tick,mc):new IntentioTransport(mc);
  const mechanical=checkpoint?restoreConfigurationTransport(checkpoint.coordinator.mechanical,checkpoint.tick,gc):configurationTransport(gc);
  const c=new ConstructioCoordinator(material,mechanical),seen=new Map();let visible=true;
  function base({observer,tick}){
   if(!visible||![A,B].includes(observer))return [];
   const obs=world.observe().observation,first=observer===A,hand=first?'a':'b',otherHand=first?'b':'a',other=first?B:A,otherId=first?2:1;
   const contact=obs.contacts.points.find(p=>p.a===hand&&p.b==='object'),peer=obs.contacts.points.find(p=>p.a===otherHand&&p.b==='object');
   if(!contact||!peer)return [];
   const a=obs.bodies.find(b=>b.id==='object'),b=obs.bodies.find(b=>b.id==='reference'),f=face(a,[0,1,0]),g=face(b,[0,-1,0]);
   const row=(id,kind,subject,signals)=>({id:id+':'+tick,kind,subject,tick,observer,signals});
   const surface=(id,body,f)=>row(id,'configuratio-surface',body,[sig('face:'+id,'label',1),...xyz('point','m',f.point),...xyz('normal','scalar',f.normal)]);
   const rows=[surface('top','object',f),surface('bottom','reference',g),row('pivot','configuratio-pivot','object',xyz('point','m',a.positionM)),row('grip','artifex-grip-contact','object',[sig('manipulator:'+hand,'label',1),...xyz('point','m',contact.pointM),...xyz('normal','scalar',contact.normalAtoB)]),row('presence','social-presence',other,[sig('performer-id','native-id',otherId)]),row('peer-contact','configuratio-peer-contact','object',[sig('performer-id','native-id',otherId),sig('manipulator:'+otherHand,'label',1)])];
   seen.set(observer,{tick,revision:obs.revision,ids:rows.map(r=>r.id)});return rows;
  }
  const sensor=c.sensor(base),s=checkpoint?PerceptioSession.restore(checkpoint.session,x=>ZetaGameBridge.restore(x),sensor):new PerceptioSession(new ZetaGameBridge({worldId:'w',config:{biology:'vita-v1',seed:27,width:3,height:3,initialPopulation:24,maxPopulation:80,maxTicks:2048}}),sensor);
  const deps={world,bindActor:({observer})=>observer===A?{humanId:A,actorId:'aa',bodyId:'a'}:observer===B?{humanId:B,actorId:'bb',bodyId:'b'}:null,admitRevision:({observer,tick,revision,evidence})=>{const x=seen.get(observer);return x?.tick===tick&&x.revision===revision&&evidence.every(id=>x.ids.includes(id));},gripPolicy:({phase})=>phase==='release'?true:{preloadN:100,maxForceN:100,maxTorqueNm:10,releaseDistanceM:.02}};
  const grips=checkpoint?PerfectioGrips.restore(checkpoint.grips,checkpoint.tick,c,deps):new PerfectioGrips(c,deps);
  let journal={version:1,entries:[]};const runtime=await UniversalRuntime.open({scope:'w',readBarrier:()=>s.publicView().tick,providers:[{id:'zeta',version:'1.27.0',offers:[],resolve:r=>r}],journalStore:{load:()=>structuredClone(journal),commit:x=>{journal=structuredClone(x);}}});
  const driver=new FabricatioDriver(runtime,s,material,{readLocal:()=>null,bind:()=>null,measure:()=>null,construction:c,grips});
  const cycle=async()=>{const r=await driver.cycle();assert.ok(!r.dispatches.length);return {report:{mechanical:r.mechanical},grip:r.grip,reserved:r.reserved};};
  return {world,s,c,grips,cycle,hide:()=>{visible=false;},checkpoint:()=>({tick:s.publicView().tick,session:s.checkpoint(),coordinator:c.checkpoint(),grips:grips.checkpoint()})};
 }
 const a=await setup(initialWorld.nativeState());
 const r0=await a.cycle();assert.equal(r0.report.mechanical.changed[0].status,'offered');assert.equal(r0.grip.status,'idle');
 const r1=await a.cycle();assert.equal(r1.report.mechanical.changed[0].status,'accepted');assert.equal(r1.grip.status,'idle');
 const r2=await a.cycle();assert.equal(r2.report.mechanical.changed[0].status,'active');assert.equal(r2.grip.status,'acquired');
 assert.equal(a.world.observe().observation.grips.filter(g=>g.status==='active').length,1);
 const checkpoint=a.checkpoint(),physical=a.world.nativeState(),b=await setup(port.restore(port.checkpoint(physical)),checkpoint);
 const r3=await a.cycle(),replayed=await b.cycle();assert.equal(r3.grip.status,'acquired');assert.deepEqual(r3,replayed);assert.deepEqual(a.checkpoint(),b.checkpoint());assert.deepEqual(a.world.nativeState(),b.world.nativeState());
 assert.equal(a.world.observe().observation.grips.filter(g=>g.status==='active').length,2);
 // Controlled loss of local observability triggers native ZETA suspension.
 // The release policy is explicitly provided by the test harness.
 a.hide();b.hide();
 const r4=await a.cycle(),r4b=await b.cycle();assert.equal(r4.report.mechanical.changed[0].status,'suspended');assert.equal(r4.grip.status,'released');assert.deepEqual(r4,r4b);
 const r5=await a.cycle(),r5b=await b.cycle();assert.equal(r5.grip.status,'released');assert.deepEqual(r5,r5b);assert.ok(r5.reserved.includes(B));
 const obs=a.world.observe().observation;assert.equal(obs.grips.filter(g=>g.status==='active').length,0);assert.equal(obs.grips.length,2);
 assert.deepEqual(a.grips.reservations(),[]);assert.deepEqual(a.checkpoint(),b.checkpoint());assert.deepEqual(a.world.nativeState(),b.world.nativeState());assert.equal(closedMatterBalance(initial,a.world.nativeState()).conserved,true);
 console.log('PERFECTIO_NATIVE '+JSON.stringify({acquired:[r2.grip.group,r3.grip.group],released:[r4.grip.group,r5.grip.group],revision:obs.revision,replay:true}));
});
