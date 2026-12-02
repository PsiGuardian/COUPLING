import test from 'node:test';import assert from 'node:assert/strict';import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';
import {connectPhysicalObservation} from '../../adapters/hydros/physical-observation.mjs';
import {CoupledPhysicalObservationWorld} from '../../src/physical-observation.mjs';
test('STRUCTURA v2 native convex world through explicit COUPLING negotiation',async()=>{
 const load=(root,file)=>import(pathToFileURL(resolve(root,file)).href);
 const h=await load(process.env.HYDROS_STRUCTURA_ROOT,'index.js'),m=await load(process.env.MORPHOS_STRUCTURA_ROOT,'src/index.js');
 const reg=new h.HydrosMaterials();reg.registerSubstance({id:'rock',revision:1,properties:{density:{value:2000,status:'estimated',source:'test'}},provenance:{kind:'test',source:'test'}});
 const z=[0,0,0],vertices=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]].map(v=>v.map(x=>x*.05+.1)),triangles=[[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[3,7,6],[3,6,2],[0,4,7],[0,7,3],[1,2,6],[1,6,5]];
 const cfg={matter:{registry:reg.snapshot(),materials:[{ref:{id:'rock',revision:1},latentUJPerG:null}],slots:[{id:'a',kind:'bulk',positionM:[-.5,.05,0],grams:[[2000,0,0]],porosity:0,areaM2:1,capacityM3:1}],actors:[{id:'agent',positionM:z,reachM:2,forceN:1000,gripN:2000,gripFriction:.5,torqueNm:100,workUJ:1e10}],heatUJ:1e13,gravityMps2:0,handlingUJPerG:10,excavationUJPerG:100,compactionPa:100},bodies:[{id:'a',velocityMps:z,angularMomentum:z,orientation:[1,0,0,0],shape:h.convexContactPort.createShape(vertices,triangles),friction:.5,restitution:0}],supports:[]};
 const port=h.convexPhysicalWorldPort,p=h.physicalObservationPortV2,initial=port.create(cfg),bridge=connectPhysicalObservation(h,m,{observationVersion:2});
 assert.equal(bridge.observationVersion,2);assert.throws(()=>connectPhysicalObservation(h,m).observeWorld('w',initial));assert.throws(()=>connectPhysicalObservation(h,m,{observationVersion:3}),/unsupported observation version/);
 const world=new CoupledPhysicalObservationWorld(bridge,{scope:'w',state:initial}),scene=new m.StructureScene('w',world.observe().observation);
 const cmd={id:'push-c',kind:'impulse',expectedRevision:0,actor:'agent',body:'a',impulseNs:[.1,0,0],pointM:[-.5,.05,0],durationS:1,maxTorqueNm:1};
 const out=world.step(cmd),s=scene.acceptCommitted(out);assert.deepEqual(world.nativeState(),p.stepWorld(initial,cmd).state);assert.equal(s.frame.observationSchemaVersion,2);assert.equal(s.frame.bodies[0].geometry.kind,'convex');assert.equal(scene.acceptCommitted(world.step(cmd)).linkBreaks.length,0);
 const move={id:'advance',kind:'advance',expectedRevision:1,durationS:.01,substeps:1,iterations:24},next=scene.acceptCommitted(world.step(move));assert.equal(next.toRevision,2);assert.ok(next.changes.bodies.upsert[0].geometry.positionM[0]>-.5);assert.deepEqual(new m.StructureScene('w',p.world(port.restore(port.checkpoint(world.nativeState())))).snapshot(),scene.snapshot());
 const invalid={...m,projectPhysicalWorld:(...args)=>{const v=m.projectPhysicalWorld(...args);delete v.observationSchemaVersion;return v;}};assert.throws(()=>connectPhysicalObservation(h,invalid,{observationVersion:2}).observeWorld('w',initial),/v2 observation support/);
});
