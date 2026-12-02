import test from 'node:test';import assert from 'node:assert/strict';
import * as h from '../../../HYDROS/index.js';
import * as m from '../../../MORPHOS/src/index.js';
import {artifexHypothesis} from '../../../ZETA/src/artifex.mjs';
import {artifexGripCommand,artifexAdvanceCommand,artifexProgress} from '../../adapters/zeta/artifex-mechanics.mjs';
import {connectPhysicalObservation} from '../../adapters/hydros/physical-observation.mjs';
import {CoupledPhysicalObservationWorld} from '../../src/physical-observation.mjs';
import {closedMatterBalance} from '../../src/verificatio.mjs';
const zero=[0,0,0],sig=(name,unit,value)=>({name,unit,value,sigma:0});
test('ARTIFEX: two locally evaluated hypotheses, native dual grip, measured concerted actuation and loss guard',()=>{
 const reg=new h.HydrosMaterials();reg.registerSubstance({id:'rock',revision:1,properties:{density:{value:2000,status:'estimated',source:'test'}},provenance:{kind:'test',source:'test'}});
 const slot=(id,positionM)=>({id,kind:'bulk',positionM,grams:[[2000,0,0]],porosity:0,areaM2:1,capacityM3:1}),body=id=>({id,velocityMps:zero,angularMomentum:zero,orientation:[1,0,0,0],shape:{kind:'box',halfM:[.05,.05,.05]},friction:.5,restitution:0}),actor=(id,positionM)=>({id,positionM,reachM:2,forceN:1000,gripN:2000,gripFriction:.5,torqueNm:100,workUJ:1e10});
 const port=h.cinematicaPhysicalWorldPort,initial=port.create({matter:{registry:reg.snapshot(),materials:[{ref:{id:'rock',revision:1},latentUJPerG:null}],slots:[slot('a',[-.1,0,0]),slot('b',[.1,0,0]),slot('object',zero),slot('reference',[0,.15,0])],actors:[actor('aa',[-.1,0,0]),actor('bb',[.1,0,0])],heatUJ:1e13,gravityMps2:0,handlingUJPerG:10,excavationUJPerG:100,compactionPa:100},bodies:['a','b','object','reference'].map(body),supports:[],actorBindings:[{actorId:'aa',bodyId:'a'},{actorId:'bb',bodyId:'b'}]});
 const world=new CoupledPhysicalObservationWorld(connectPhysicalObservation(h,m,{observationVersion:5}),{scope:'w',state:initial});
 const tick=1,phys={energy:90,hydration:90,rest:90,satiety:90};
 const context=(obs,i)=>{
  const hand=i===0?'a':'b',observer='w:human:'+(i+1),actorId=i===0?'aa':'bb',contact=obs.contacts.points.find(p=>p.a===hand&&p.b==='object');
  if(!contact)return null;
  const a=obs.bodies.find(b=>b.id==='object'),b=obs.bodies.find(b=>b.id==='reference');
  // Explicit axis-aligned fixture only: measured face centers from native pose and dimensions.
  const row=(id,kind,subject,p,n,extra=[])=>({id,kind,subject,tick,observer,signals:[...p.map((x,j)=>sig('point-'+['x','y','z'][j],'m',x)),...n.map((x,j)=>sig('normal-'+['x','y','z'][j],'scalar',x)),...extra]});
  const rows=[row('face-object','artifex-surface','object',[a.positionM[0],a.positionM[1]+a.shape.halfM[1],a.positionM[2]],[0,1,0]),row('face-ref','artifex-surface','reference',[b.positionM[0],b.positionM[1]-b.shape.halfM[1],b.positionM[2]],[0,-1,0]),row('grip','artifex-grip-contact','object',contact.pointM,contact.normalAtoB,[sig('manipulator:'+hand,'label',1)])];
  const r=artifexHypothesis({observer,rows},{body:'object',reference:'reference'},tick,phys);assert.equal(r.status,'hypothesis');
  return {hypothesis:r.hypothesis,binding:{humanId:observer,actorId,bodyId:hand},admitted:true,physicalRevision:obs.revision};
 };
 const grip=(obs,i,p=context(obs,i))=>artifexGripCommand(obs,p,{tick,id:'grip-'+i,group:'g'+i,preloadN:100,maxForceN:100,maxTorqueNm:10,releaseDistanceM:.02});
 let obs=world.observe().observation;const p0=context(obs,0),bad=structuredClone(p0);bad.hypothesis.gripPointM[1]+=1;assert.equal(grip(obs,0,bad),null);
 assert.throws(()=>grip(obs,0,{...p0,admitted:false}));
 const g0=world.step(grip(obs,0));assert.equal(g0.status,'committed');obs=g0.observation;
 assert.throws(()=>grip(obs,0,p0));
 const g1=world.step(grip(obs,1));obs=g1.observation;assert.ok(obs.actors.every(a=>a.activeGripIds.length===1));
 const ps=[context(obs,0),context(obs,1)],wrenches=[{actor:'aa',forceN:[0,10,0],torqueNm:zero},{actor:'bb',forceN:[0,10,0],torqueNm:zero}];
 const options={tick,id:'move',durationS:.01,substeps:4,iterations:48,wrenches};
 assert.throws(()=>artifexAdvanceCommand(obs,[ps[0],ps[0]],options));
 const cmd=artifexAdvanceCommand(obs,ps,options);assert.ok(cmd);
 const moved=world.step(cmd),report=artifexProgress(obs,moved,'object',ps[0].hypothesis.displacementM);
 assert.ok(report.progressM>0);assert.ok(report.activeGripIds.length===2);assert.ok(moved.receipt.result.actuationReceipts.reduce((s,r)=>s+r.workUJ,0)>0);
 assert.equal(closedMatterBalance(initial,world.nativeState()).conserved,true);
 const scene=new m.StructureScene('w',moved.observation),physical=world.nativeState(),restored=port.restore(port.checkpoint(physical));assert.deepEqual(restored,physical);
 assert.deepEqual(new m.StructureScene('w',h.physicalObservationPortV5.world(restored)).snapshot(),scene.snapshot());
 const released=world.step({id:'end-a',kind:'release-constraint',expectedRevision:moved.observation.revision,actor:'aa',group:'g0'});
 const now=released.observation,again=ps.map(p=>({...p,physicalRevision:now.revision}));
 assert.equal(artifexAdvanceCommand(now,again,{...options,id:'after-loss'}),null);
 console.log('ARTIFEX_NATIVE '+JSON.stringify({progressM:report.progressM,displacementM:report.displacementM,activeGripIds:report.activeGripIds,revision:moved.observation.revision,workUJ:moved.receipt.result.actuationReceipts.reduce((s,r)=>s+r.workUJ,0)}));
});

import {structuralTransition} from '../../adapters/zeta/structural-observation.mjs';
test('ARTIFEX load qualification: a native mixed bond is loaded in tension; fracture and conservation are observed',()=>{
 const reg=new h.HydrosMaterials();
 for(const [id,density] of [['soil',2000],['water',1000],['rock',2000]])reg.registerSubstance({id,revision:1,properties:{density:{value:density,status:'estimated',source:'test'}},provenance:{kind:'test',source:'test'}});
 const registry=reg.snapshot();registry.entries=registry.entries.map(e=>e.id==='soil'?{...e,properties:{...e.properties,young:{value:2000,lower:2000,upper:2000,status:'estimated',source:'test'},ruptureStress:{value:1000,lower:1000,upper:1000,status:'estimated',source:'test'}}}:e);
 const slot=(id,kind,positionM,grams,porosity=0)=>({id,kind,positionM,grams,porosity,areaM2:1,capacityM3:1}),body=id=>({id,velocityMps:zero,angularMomentum:zero,orientation:[1,0,0,0],shape:{kind:'box',halfM:[.05,.05,.05]},friction:.5,restitution:0});
 // Reduced non-articulated tensile bench, independent of the dual-grip test.
 const initial=h.physicalWorldPort.create({matter:{registry,materials:['soil','water','rock'].map(id=>({ref:{id,revision:1},latentUJPerG:id==='water'?2000000000:null})),slots:[
 slot('soil','bed',[-1,0,0],[[1000,0,0],zero,zero],.5),slot('water','vessel',[-1,0,0],[zero,[0,1000,0],zero]),slot('mix','bulk',zero,[zero,zero,zero],.3),
 slot('ab','bulk',[0,.1,0],[zero,zero,zero],.3),slot('a','bulk',[0,.05,0],[zero,zero,[2000,0,0]]),slot('b','bulk',[0,.15-1e-10,0],[zero,zero,[2000,0,0]])],
 actors:[{id:'bench',positionM:zero,reachM:2,forceN:1000,gripN:2000,gripFriction:.5,torqueNm:100,workUJ:1e10}],heatUJ:1e13,gravityMps2:0,handlingUJPerG:10,excavationUJPerG:100,compactionPa:100},bodies:['a','b'].map(body),supports:[]});
 const world=new CoupledPhysicalObservationWorld(connectPhysicalObservation(h,m),{scope:'load-bench',state:initial});
 const step=(id,kind,params)=>world.step({id,kind,expectedRevision:world.nativeState().revision,...params});
 const matter=(id,operation)=>step(id,'matter',{operation:{actor:'bench',...operation}});
 matter('soil',{kind:'excavate',from:'soil',to:'mix',constituent:0,phase:'solid',grams:600});
 matter('water',{kind:'mix',from:'water',to:'mix',constituent:1,phase:'liquid',grams:300});
 matter('deposit',{kind:'transfer-mixture',from:'mix',to:'ab',grams:600});
 const bond=step('bond','bond',{actor:'bench',a:'a',b:'b',linkId:'joint-ab',materialSlot:'ab',areaM2:.005,thicknessM:.001,law:{dryFactor:.1,peakFactor:.5,wetFactor:.2,peakSaturation:.5}});
 assert.equal(bond.observation.links[0].broken,false);assert.equal(bond.projection.assemblies[0].bodyIds.length,2);
 const position=bond.observation.bodies.find(b=>b.id==='b').positionM;
 step('tensile-pulse','impulse',{actor:'bench',body:'b',impulseNs:[0,2,0],pointM:position,durationS:.1,maxTorqueNm:1});
 let loss=null,fractureJ=0;
 for(let n=0;n<10&&!loss;n++){
  const before=world.observe().observation,r=step('load-'+n,'advance',{durationS:.005,substeps:10,iterations:24}),report=structuralTransition(before,r);
  fractureJ+=report.nativeFractureLossJ;
  loss=report.rows.find(x=>x.id==='joint-ab'&&x.status==='lost')??null;
 }
 assert.ok(loss);assert.ok(loss.extensionM>0);assert.ok(fractureJ>0);
 assert.equal(world.observe().observation.links[0].broken,true);assert.equal(world.observe().projection.assemblies.length,0);
 assert.equal(closedMatterBalance(initial,world.nativeState()).conserved,true);
 const state=world.nativeState(),restored=h.physicalWorldPort.restore(h.physicalWorldPort.checkpoint(state));assert.deepEqual(restored,state);
 console.log('ARTIFEX_TENSILE '+JSON.stringify({extensionM:loss.extensionM,fractureLossJ:fractureJ,breakForceN:bond.receipt.result.breakForceN,stiffnessNpm:bond.receipt.result.stiffnessNpm,revision:state.revision}));
});
