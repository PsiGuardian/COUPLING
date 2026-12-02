import test from 'node:test';import assert from 'node:assert/strict';
import * as h from '../../../HYDROS/index.js';
import * as m from '../../../MORPHOS/src/index.js';
import {configurationEffort} from '../../../ZETA/src/configuratio.mjs';
import {normalizeIntentio,intentioEvent} from '../../../ZETA/src/intentio.mjs';
import {normalizeConfigurationOffer,configurationOfferEvent} from '../../../ZETA/src/configuratio-consent.mjs';
import {PerceptioSession} from '../../../ZETA/src/perceptio-session.mjs';import {ZetaGameBridge} from '../../../ZETA/src/game-bridge.js';
import {IntentioTransport} from '../../adapters/zeta/intentio-transport.mjs';
import {ConstructioCoordinator,configurationTransport,restoreConfigurationTransport} from '../../adapters/zeta/constructio.mjs';
import {ConstructioMotion} from '../../adapters/zeta/constructio-motion.mjs';
import {FabricatioDriver} from '../../adapters/zeta/fabricatio-driver.mjs';
import {UniversalRuntime} from '../../src/universalis.mjs';
import {connectPhysicalObservation} from '../../adapters/hydros/physical-observation.mjs';
import {CoupledPhysicalObservationWorld} from '../../src/physical-observation.mjs';
import {closedMatterBalance} from '../../src/verificatio.mjs';
const zero=[0,0,0],sig=(name,unit,value)=>({name,unit,value,sigma:0});
const xyz=(prefix,unit,v)=>v.map((x,i)=>sig(prefix+'-'+['x','y','z'][i],unit,x));
const A='w:human:1',B='w:human:2',mc={normalizeIntentio,intentioEvent},gc={normalizeConfigurationOffer,configurationOfferEvent};
test('CONSTRUCTIO native acknowledged mechanical agreement, FABRICATIO correction and full-state replay of a pulse',async()=>{
 const reg=new h.HydrosMaterials();reg.registerSubstance({id:'rock',revision:1,properties:{density:{value:2000,status:'estimated',source:'test'}},provenance:{kind:'test',source:'test'}});
 const slot=(id,positionM)=>({id,kind:'bulk',positionM,grams:[[2000,0,0]],porosity:0,areaM2:1,capacityM3:1}),body=id=>({id,velocityMps:zero,angularMomentum:zero,orientation:id==='reference'?[Math.cos(.04),0,0,Math.sin(.04)]:[1,0,0,0],shape:{kind:'box',halfM:[.05,.05,.05]},friction:.5,restitution:0}),actor=(id,positionM)=>({id,positionM,reachM:2,forceN:1000,gripN:2000,gripFriction:.5,torqueNm:100,workUJ:1e10});
 const port=h.cinematicaPhysicalWorldPort,initial=port.create({matter:{registry:reg.snapshot(),materials:[{ref:{id:'rock',revision:1},latentUJPerG:null}],slots:[slot('a',[-.1,0,0]),slot('b',[.1,0,0]),slot('object',zero),slot('reference',[0,.15,0])],actors:[actor('aa',[-.1,0,0]),actor('bb',[.1,0,0])],heatUJ:1e13,gravityMps2:0,handlingUJPerG:10,excavationUJPerG:100,compactionPa:100},bodies:['a','b','object','reference'].map(body),supports:[],actorBindings:[{actorId:'aa',bodyId:'a'},{actorId:'bb',bodyId:'b'}]});

 const bridge=connectPhysicalObservation(h,m,{observationVersion:5});
 const initialWorld=new CoupledPhysicalObservationWorld(bridge,{scope:'w',state:initial});
 // Reduced fixture with two pre-existing native grips. This does not certify
 // autonomous hand approach or the cognitive admission of the initial grips.
 for(const [i,actor,hand] of [[0,'aa','a'],[1,'bb','b']]){
  const o=initialWorld.observe().observation;assert.ok(o.contacts.points.some(p=>p.a===hand&&p.b==='object'));
  initialWorld.step({id:'fixture-grip-'+i,kind:'constrain',expectedRevision:o.revision,actor,manipulatorBody:hand,body:'object',group:'g'+i,constraintKind:'grip',contactIndices:[0],preloadN:100,maxForceN:100,maxTorqueNm:10,releaseDistanceM:.02});
 }
 const rotate=(q,v)=>{const [w,x,y,z]=q,[a,b,c]=v,t=[2*(y*c-z*b),2*(z*a-x*c),2*(x*b-y*a)];return [a+w*t[0]+y*t[2]-z*t[1],b+w*t[1]+z*t[0]-x*t[2],c+w*t[2]+x*t[1]-y*t[0]];};
 const face=(b,n)=>({normal:rotate(b.orientationWXYZ,n),point:b.positionM.map((x,i)=>x+rotate(b.orientationWXYZ,n.map((v,j)=>v*b.shape.halfM[j]))[i])});
 async function setup(state,checkpoint=null){
  const world=new CoupledPhysicalObservationWorld(bridge,{scope:'w',state});
  const material=checkpoint?IntentioTransport.restore(checkpoint.coordinator.material,checkpoint.tick,mc):new IntentioTransport(mc);
  const mechanical=checkpoint?restoreConfigurationTransport(checkpoint.coordinator.mechanical,checkpoint.tick,gc):configurationTransport(gc);
  const c=new ConstructioCoordinator(material,mechanical),seen=new Map();
  function base({observer,tick}){
   if(![A,B].includes(observer))return [];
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
  const deps={world,bindActor:({observer})=>observer===A?{humanId:A,actorId:'aa',bodyId:'a'}:observer===B?{humanId:B,actorId:'bb',bodyId:'b'}:null,admitRevision:({observer,tick,revision,evidence})=>{const x=seen.get(observer);return x?.tick===tick&&x.revision===revision&&evidence.every(id=>x.ids.includes(id));},configurationEffort};
  const motion=checkpoint?ConstructioMotion.restore(checkpoint.motion,checkpoint.tick,c,deps):new ConstructioMotion(c,deps);
  let journal={version:1,entries:[]};const runtime=await UniversalRuntime.open({scope:'w',readBarrier:()=>s.publicView().tick,providers:[{id:'zeta',version:'1.27.0',offers:[],resolve:r=>r}],journalStore:{load:()=>structuredClone(journal),commit:x=>{journal=structuredClone(x);}}});
  const d=new FabricatioDriver(runtime,s,material,{readLocal:()=>null,bind:()=>null,measure:()=>null,construction:c,motion});
  return {world,s,c,motion,d,checkpoint:()=>({tick:s.publicView().tick,session:s.checkpoint(),coordinator:c.checkpoint(),motion:motion.checkpoint()})};
 }
 const a=await setup(initialWorld.nativeState());
 const r0=await a.d.cycle();assert.equal(r0.mechanical.changed[0].status,'offered');assert.equal(r0.motion.status,'idle');
 const r1=await a.d.cycle();assert.equal(r1.mechanical.changed[0].status,'accepted');assert.equal(r1.motion.status,'idle');
 const checkpoint=a.checkpoint(),physical=a.world.nativeState(),b=await setup(port.restore(port.checkpoint(physical)),checkpoint);
 assert.equal(checkpoint.tick,2);
 const before=a.world.observe().observation.bodies.find(x=>x.id==='object'),r2=await a.d.cycle(),replayed=await b.d.cycle();
 assert.equal(r2.mechanical.changed[0].status,'active');assert.equal(r2.motion.status,'committed');assert.deepEqual(r2,replayed);assert.deepEqual(a.checkpoint(),b.checkpoint());assert.deepEqual(a.world.nativeState(),b.world.nativeState());
 const after=a.world.observe().observation.bodies.find(x=>x.id==='object'),displacementM=Math.hypot(...after.positionM.map((x,i)=>x-before.positionM[i])),angularChangeRad=2*Math.acos(Math.min(1,Math.abs(after.orientationWXYZ.reduce((s,x,i)=>s+x*before.orientationWXYZ[i],0))));
 assert.ok(displacementM>0);assert.ok(angularChangeRad>0);assert.equal(closedMatterBalance(initial,a.world.nativeState()).conserved,true);
 console.log('CONSTRUCTIO_NATIVE '+JSON.stringify({tick:2,displacementM,angularChangeRad,revision:r2.motion.toRevision,replay:true}));
});
