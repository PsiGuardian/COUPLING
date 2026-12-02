import test from 'node:test';import assert from 'node:assert/strict';import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';
import {connectPhysicalObservation} from '../../adapters/hydros/physical-observation.mjs';
import {CoupledPhysicalObservationWorld} from '../../src/physical-observation.mjs';
test('native v3–v5 constraint transactions through COUPLING, replay and restoration',async()=>{
 const load=(root,file)=>import(pathToFileURL(resolve(root,file)).href);
 const h=await load(process.env.HYDROS_CONSTRAINT_ROOT,'index.js'),m=await load(process.env.MORPHOS_CONSTRAINT_ROOT,'src/index.js');
 const reg=new h.HydrosMaterials();reg.registerSubstance({id:'rock',revision:1,properties:{density:{value:2000,status:'estimated',source:'test'}},provenance:{kind:'test',source:'test'}});
 const z=[0,0,0],slot=(id,positionM)=>({id,kind:'bulk',positionM,grams:[[2000,0,0]],porosity:0,areaM2:1,capacityM3:1}),b=id=>({id,velocityMps:z,angularMomentum:z,orientation:[1,0,0,0],shape:{kind:'box',halfM:[.05,.05,.05]},friction:.5,restitution:0});
 const cfg={matter:{registry:reg.snapshot(),materials:[{ref:{id:'rock',revision:1},latentUJPerG:null}],slots:[slot('a',[0,.1,0]),slot('b',z)],actors:[{id:'agent',positionM:[0,.1,0],reachM:2,forceN:1000,gripN:2000,gripFriction:.5,torqueNm:100,workUJ:1e10}],heatUJ:1e13,gravityMps2:0,handlingUJPerG:10,excavationUJPerG:100,compactionPa:100},bodies:[b('a'),b('b')],supports:[],actorBindings:[{actorId:'agent',bodyId:'a'}]};
 for(const [v,port] of [[3,h.dynamicPhysicalWorldPort],[4,h.actuatedPhysicalWorldPort],[5,h.cinematicaPhysicalWorldPort]]){
  const bridge=connectPhysicalObservation(h,m,{observationVersion:v}),initial=port.create(cfg),world=new CoupledPhysicalObservationWorld(bridge,{scope:'w',state:initial}),scene=new m.StructureScene('w',world.observe().observation);
  const cmd=v===3?{id:'g',kind:'grasp',expectedRevision:0,actor:'agent',body:'b',gripId:'grip',contactIndex:0,preloadN:1000,releaseDistanceM:.02}:v===4?{id:'g4',kind:'constrain',expectedRevision:0,actor:'agent',body:'b',group:'g',constraintKind:'grip',contactIndices:[0,1,2,3],preloadN:100,maxForceN:100,maxTorqueNm:10,releaseDistanceM:.02}:{id:'j5',kind:'attach-joint',expectedRevision:0,actor:'agent',a:'a',b:'b',jointId:'j',jointKind:'hinge',contactIndex:0,axisWorld:[0,1,0],min:-.2,max:.2,limitTolerance:.005,maxAxisErrorRad:.1,maxGapM:.01,maxForceN:100,maxTorqueNm:10,maxMotorEffort:1};
  const out=world.step(cmd),frame=scene.acceptCommitted(out);assert.equal(frame.frame.observationSchemaVersion,v);assert.deepEqual(world.nativeState(),port.step(initial,cmd).state);assert.equal(scene.acceptCommitted(world.step(cmd)).status,'retry');
  const saved=port.checkpoint(world.nativeState()),restored=new CoupledPhysicalObservationWorld(bridge,{scope:'w',state:port.restore(saved)});assert.deepEqual(restored.observe(),world.observe());assert.deepEqual(new m.StructureScene('w',restored.observe().observation).snapshot(),scene.snapshot());
  const release=v===3?{id:'end',kind:'release-grip',expectedRevision:1,actor:'agent',gripId:'grip'}:v===4?{id:'end',kind:'release-constraint',expectedRevision:1,actor:'agent',group:'g'}:{id:'end',kind:'detach-joint',expectedRevision:1,actor:'agent',jointId:'j'};
  assert.deepEqual(restored.step(release),world.step(release));assert.equal(world.observe().observation.revision,2);
 }
});
