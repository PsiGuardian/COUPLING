import test from 'node:test';import assert from 'node:assert/strict';
import {Synchronia} from '../../adapters/zeta/synchronia.mjs';
import {ZetaGameBridge} from '../../../ZETA/src/game-bridge.js';
import * as h from '../../../HYDROS/index.js';
test('native biological representation and native HYDROS actor binding: fail closed until NATURA position exists',()=>{
 const z=new ZetaGameBridge({worldId:'w',config:{biology:'vita-v1',seed:27,width:3,height:3,initialPopulation:24,maxPopulation:80,maxTicks:2048}}),representation=z.representation();
 const reg=new h.HydrosMaterials();reg.registerSubstance({id:'rock',revision:1,properties:{density:{value:2000,status:'estimated',source:'test'}},provenance:{kind:'test',source:'test'}});
 const v=[0,0,0],slot=(id,positionM)=>({id,kind:'bulk',positionM,grams:[[2000,0,0]],porosity:0,areaM2:1,capacityM3:1}),body=id=>({id,velocityMps:v,angularMomentum:v,orientation:[1,0,0,0],shape:{kind:'box',halfM:[.05,.05,.05]},friction:.5,restitution:0}),actor=(id,positionM)=>({id,positionM,reachM:2,forceN:1000,gripN:2000,gripFriction:.5,torqueNm:100,workUJ:1e10});
 const state=h.dynamicPhysicalWorldPort.create({matter:{registry:reg.snapshot(),materials:[{ref:{id:'rock',revision:1},latentUJPerG:null}],slots:[slot('ba',[0,0,0]),slot('bb',[1,0,0])],actors:[actor('a',[0,0,0]),actor('b',[1,0,0])],heatUJ:1e13,gravityMps2:0,handlingUJPerG:10,excavationUJPerG:100,compactionPa:100},bodies:[body('ba'),body('bb')],supports:[],actorBindings:[{actorId:'a',bodyId:'ba'},{actorId:'b',bodyId:'bb'}]});
 const observation=h.physicalObservationPortV3.world(state),ids=['w:human:1','w:human:2'],s=new Synchronia({worldId:'w',physicalScope:'m',offsetXZ:[0,0],toleranceM:.01,bindings:[{humanId:ids[0],actorId:'a',bodyId:'ba'},{humanId:ids[1],actorId:'b',bodyId:'bb'}]});
 const input={representation,physicalScope:'m',physicalTick:0,observation};assert.equal(s.participants(input,ids).status,'blocked');assert.ok(s.observe(input).rows.every(r=>r.reason==='position-unavailable'));
 // Controlled coordinate fixture tests alignment against real native actor/body identities, not native locomotion.
 const fixture=structuredClone(representation);for(const [i,id] of ids.entries())fixture.organisms.find(a=>a.id===id).body={positionFrame:'natura-world',position:{x:i,z:0}};
 assert.equal(s.participants({...input,representation:fixture},ids).status,'aligned-horizontal');
 assert.deepEqual(h.physicalObservationPortV3.world(state),observation);
});
