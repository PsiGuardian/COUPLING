import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';
import {connectPhysicalObservation} from '../../adapters/hydros/physical-observation.mjs';import {CoupledPhysicalObservationWorld} from '../../src/physical-observation.mjs';
const matrix=JSON.parse(readFileSync(new URL('../fixtures/hydros-compatibility-r2.json',import.meta.url))),spec=matrix.providers.find(x=>x.id===process.env.COMPAT_PROVIDER);
const load=(root,file)=>import(pathToFileURL(resolve(root,file)).href);
function config(h,v){
 const reg=new h.HydrosMaterials();reg.registerSubstance({id:'rock',revision:1,properties:{density:{value:2000,status:'estimated',source:'test'}},provenance:{kind:'test',source:'test'}});
 const z=[0,0,0],slot=(id,kind,positionM,g,porosity=0)=>({id,kind,positionM,grams:[[g,0,0]],porosity,areaM2:1,capacityM3:1});
 return {matter:{registry:reg.snapshot(),materials:[{ref:{id:'rock',revision:1},latentUJPerG:null}],slots:[slot('a','bulk',z,2000),slot('soil','bed',[1,0,0],10000,.5),slot('pile','bulk',[.5,0,0],0)],actors:[{id:'agent',positionM:z,reachM:2,forceN:1000,gripN:2000,gripFriction:.5,torqueNm:100,workUJ:1e10}],heatUJ:1e13,gravityMps2:0,handlingUJPerG:10,excavationUJPerG:100,compactionPa:100},bodies:[{id:'a',velocityMps:z,angularMomentum:z,orientation:[1,0,0,0],shape:{kind:'box',halfM:[.05,.05,.05]},friction:.5,restitution:0}],supports:[],...(v>=3?{actorBindings:[{actorId:'agent',bodyId:'a'}]}:{})};
}
for(const v of spec.observations)test('CP-02 observation v'+v+' exact material receipts, conflicts, schema and checkpoint',async()=>{
 const h=await load(process.env.COMPAT_HYDROS_ROOT,'index.js'),m=await load(process.env.COMPAT_MORPHOS_ROOT,'src/index.js'),port=h[matrix.worldPorts[v-1]],p=v===1?h.physicalObservationPort:h['physicalObservationPortV'+v];
 const initial=port.create(config(h,v)),bridge=connectPhysicalObservation(h,m,{observationVersion:v}),world=new CoupledPhysicalObservationWorld(bridge,{scope:'compatibility',state:initial}),scene=new m.StructureScene('compatibility',world.observe().observation);
 assert.equal(initial.version,v);assert.equal(initial.mechanics.version,matrix.mechanicalVersions[v-1]);assert.equal(world.observe().observation.schemaVersion,v);
 const cmd={id:'excavate',kind:'matter',expectedRevision:0,operation:{kind:'excavate',actor:'agent',from:'soil',to:'pile',constituent:0,phase:'solid',grams:1000}};
 const native=p.stepWorld(initial,cmd),out=world.step(cmd),frame=scene.acceptCommitted(out);
 assert.deepEqual(world.nativeState(),native.state);assert.deepEqual(out.receipt,native.receipt);assert.deepEqual(out.delta,native.delta);assert.equal(out.observation.revision,1);assert.equal(initial.revision,0);
 assert.deepEqual(frame.materialChanges.map(x=>x.differenceG[0].solidG).sort((a,b)=>a-b),[-1000,1000]);assert.deepEqual(out.observation.balances.constituents,p.world(initial).balances.constituents);
 const before=world.nativeState(),observation=world.observe(),retry=world.step(cmd);assert.equal(retry.status,'retry');assert.equal(retry.delta,null);assert.equal(scene.acceptCommitted(retry).materialChanges.length,0);
 assert.throws(()=>world.step({...cmd,id:'stale'}));assert.throws(()=>world.step({...cmd,operation:{...cmd.operation,grams:999}}));assert.deepEqual(world.nativeState(),before);assert.deepEqual(world.observe(),observation);
 const malformed=structuredClone(out);malformed.delta.slots=[];assert.throws(()=>m.projectPhysicalTransition('compatibility',p.world(initial,{includeContacts:false}),{...malformed,retry:false,observationStatus:'committed'}));
 const checkpoint=port.checkpoint(before),restored=port.restore(checkpoint);assert.deepEqual(restored,before);assert.deepEqual(new CoupledPhysicalObservationWorld(bridge,{scope:'compatibility',state:restored}).observe(),observation);
 assert.deepEqual(new m.StructureScene('compatibility',p.world(restored)).snapshot(),scene.snapshot());
 for(const other of spec.observations.filter(x=>x!==v)){assert.throws(()=>connectPhysicalObservation(h,m,{observationVersion:other}).observeWorld('compatibility',restored));assert.throws(()=>h[matrix.worldPorts[other-1]].restore(checkpoint));}
 assert.equal(out.observation.unavailable.terrainMesh.status,'unavailable');
});
