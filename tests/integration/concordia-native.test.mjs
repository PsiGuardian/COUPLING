import test from 'node:test';import assert from 'node:assert/strict';
import * as h from '../../../HYDROS/index.js';
import {Concordia} from '../../adapters/zeta/concordia.mjs';
import {ZetaGameBridge} from '../../../ZETA/src/game-bridge.js';
test('native CINEMATICA v5 contact admission, two distinct actors, no remote grip or invented motion',()=>{
 const z=new ZetaGameBridge({worldId:'w',config:{biology:'vita-v1',seed:27,width:3,height:3,initialPopulation:24,maxPopulation:80,maxTicks:2048}}),rep=z.representation();
 const reg=new h.HydrosMaterials();reg.registerSubstance({id:'rock',revision:1,properties:{density:{value:2000,status:'estimated',source:'test'}},provenance:{kind:'test',source:'test'}});
 const v=[0,0,0],slot=(id,positionM)=>({id,kind:'bulk',positionM,grams:[[2000,0,0]],porosity:0,areaM2:1,capacityM3:1}),body=id=>({id,velocityMps:v,angularMomentum:v,orientation:[1,0,0,0],shape:{kind:'box',halfM:[.05,.05,.05]},friction:.5,restitution:0}),actor=(id,positionM)=>({id,positionM,reachM:2,forceN:1000,gripN:2000,gripFriction:.5,torqueNm:100,workUJ:1e10});
 const port=h.cinematicaPhysicalWorldPort,obs=h.physicalObservationPortV5,state=port.create({matter:{registry:reg.snapshot(),materials:[{ref:{id:'rock',revision:1},latentUJPerG:null}],slots:[slot('a',[-.1,0,0]),slot('b',[.1,0,0]),slot('object',v)],actors:[actor('aa',[-.1,0,0]),actor('bb',[.1,0,0])],heatUJ:1e13,gravityMps2:0,handlingUJPerG:10,excavationUJPerG:100,compactionPa:100},bodies:['a','b','object'].map(body),supports:[],actorBindings:[{actorId:'aa',bodyId:'a'},{actorId:'bb',bodyId:'b'}]});
 const initial=obs.world(state),ids=['w:human:1','w:human:2'],fixture=structuredClone(rep);
 // Controlled representation coordinates, not locomotion or spontaneous cognition.
 for(const [i,id] of ids.entries())fixture.organisms.find(x=>x.id===id).body={positionFrame:'natura-world',position:{x:i===0?-.1:.1,z:0}};
 const c=new Concordia({worldId:'w',physicalScope:'m',offsetXZ:[0,0],toleranceM:.01}),bindings=[{humanId:ids[0],actorId:'aa',bodyId:'a'},{humanId:ids[1],actorId:'bb',bodyId:'b'}];
 assert.equal(c.sample({representation:fixture,physicalScope:'m',physicalTick:0,observation:initial},{add:bindings}).rows.length,2);
 const command=(id,actor,expectedRevision,body='object')=>({id,kind:'constrain',expectedRevision,actor,body,group:id,constraintKind:'grip',contactIndices:[0],preloadN:100,maxForceN:100,maxTorqueNm:10,releaseDistanceM:.02});
 assert.throws(()=>port.step(state,command('remote','aa',0,'b')));assert.deepEqual(obs.world(state),initial);
 const p=port.step(state,command('grip-a','aa',0)),q=port.step(p.state,command('grip-b','bb',1)),after=obs.world(q.state);
 assert.equal(after.actors.find(x=>x.id==='aa').activeGripIds.length,1);assert.equal(after.actors.find(x=>x.id==='bb').activeGripIds.length,1);
 assert.deepEqual(obs.world(port.restore(port.checkpoint(q.state))),after);
 const f={...fixture,tick:1},r=c.sample({representation:f,physicalScope:'m',physicalTick:1,observation:after});
 assert.ok(r.rows.every(x=>x.motion==='stationary'));assert.equal(r.physicalRevision,2);
});

test('unmodified native NATURA coordinates and independently advanced CINEMATICA: measured displacement, not inferred common locomotion',()=>{
 const physicsPort={version:h.HYDROS_PORT_VERSION,implementationVersion:h.HYDROS_VERSION,SOLIDS:h.SOLIDS,DESIGN_SPACE:h.DESIGN_SPACE,PROBE_HEAT_J:h.PROBE_HEAT_J,REFERENCE_FLUID:h.REFERENCE_FLUID,normalizeDesign:h.normalizeDesign,designId:h.designId,designInputs:h.designInputs,evaluateDesign:h.evaluateDesign,probeFluid:h.probeFluid,validateFluid:h.validateFluid,createMatter:x=>new h.HydrosMatter(x),restoreMatter:(x,s)=>h.HydrosMatter.restore(x,s),metabolism:h.metabolicPort,biosphere:h.biospherePort,natura:h.naturaPort,wildlife:h.wildlifePort,portableFood:h.portableFoodPort,edibleTissue:h.edibleTissuePort,kinesis:h.kinesisPort};
 const z=new ZetaGameBridge({worldId:'native',config:{biology:'vita-v1',fauna:'fauna-v1',physiology:'physiologia-v1',metabolism:'metabolismos-v1',biosphere:'biosphera-v1',natura:'natura-v2',seed:27,width:3,height:3,initialPopulation:40,maxPopulation:80,maxTicks:256}},{physicsPort});
 const rep=z.representation(),people=rep.organisms.filter(x=>x.kind==='human'&&x.body.positionFrame==='natura-world');
 const p=people[0],q=people.find(x=>Math.hypot(x.body.position.x-p.body.position.x,x.body.position.z-p.body.position.z)>2);assert.ok(p&&q);
 const reg=new h.HydrosMaterials();reg.registerSubstance({id:'rock',revision:1,properties:{density:{value:2000,status:'estimated',source:'test'}},provenance:{kind:'test',source:'test'}});
 const v=[0,0,0],bindings=[p,q].map((x,i)=>({humanId:x.id,actorId:'actor'+i,bodyId:'body'+i}));
 const positions=[p,q].map(x=>[x.body.position.x,0,x.body.position.z]);
 const slots=bindings.map((b,i)=>({id:b.bodyId,kind:'bulk',positionM:positions[i],grams:[[2000,0,0]],porosity:0,areaM2:1,capacityM3:1}));
 const actors=bindings.map((b,i)=>({id:b.actorId,positionM:positions[i],reachM:2,forceN:1000,gripN:2000,gripFriction:.5,torqueNm:100,workUJ:1e10}));
 const bodies=bindings.map((b,i)=>({id:b.bodyId,velocityMps:i===0?[.5,0,0]:v,angularMomentum:v,orientation:[1,0,0,0],shape:{kind:'box',halfM:[.05,.05,.05]},friction:.5,restitution:0}));
 const port=h.cinematicaPhysicalWorldPort,obs=h.physicalObservationPortV5,state=port.create({matter:{registry:reg.snapshot(),materials:[{ref:{id:'rock',revision:1},latentUJPerG:null}],slots,actors,heatUJ:1e13,gravityMps2:0,handlingUJPerG:10,excavationUJPerG:100,compactionPa:100},bodies,supports:[],actorBindings:bindings.map(({actorId,bodyId})=>({actorId,bodyId}))});
 const c=new Concordia({worldId:'native',physicalScope:'native-m',offsetXZ:[0,0],toleranceM:.01});
 const input=(representation,observation)=>({representation,physicalScope:'native-m',physicalTick:representation.tick,observation});
 assert.ok(c.sample(input(rep,obs.world(state)),{add:bindings}).rows.every(x=>x.status==='aligned-horizontal'));
 const step=port.step(state,{id:'native-advance',kind:'advance',expectedRevision:0,durationS:.2,substeps:2,iterations:8});
 z.step(1);const after=obs.world(step.state),next=input(z.representation(),after),restored=Concordia.restore(c.checkpoint());
 const report=c.sample(next);assert.deepEqual(report,restored.sample(next));assert.equal(report.physicalRevision,1);assert.ok(Math.abs(report.physicalTimeS-.2)<1e-8);
 const r=report.rows.find(x=>x.humanId===p.id);assert.ok(Math.abs(r.mechanicalDeltaM-.1)<1e-7);assert.equal(r.mechanicalDeltaM,r.horizontalMechanicalDeltaM);assert.ok(Number.isFinite(r.ecologicalDeltaM));
 assert.deepEqual(obs.world(state).bodies.map(b=>b.positionM),positions);assert.deepEqual(obs.world(port.restore(port.checkpoint(step.state))),after);
});
