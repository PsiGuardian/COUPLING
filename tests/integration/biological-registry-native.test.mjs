import test from 'node:test';import assert from 'node:assert/strict';
import {SharedAnatomyRegistry,SharedMechanics,connectSharedMechanics} from '../../adapters/hydros/shared-mechanics.mjs';
import {sampleBiologicalRegistry} from '../../adapters/zeta/biological-registry.mjs';
import {ZetaGameBridge} from '../../../ZETA/src/game-bridge.js';
import * as h from '../../../HYDROS/index.js';
import * as m from '../../../MORPHOS/src/index.js';
import {createSocietasFixture} from '../../../HYDROS/examples/societas-fixture.js';
test('ZC-01 native biological ledger binds a founder and retires only on native death',()=>{
 const z=new ZetaGameBridge({worldId:'w',config:{biology:'vita-v1',fauna:'fauna-v1',seed:27,width:3,height:3,initialPopulation:24,maxPopulation:80,maxTicks:2048}});
 const host=new SharedMechanics(connectSharedMechanics(h,{mode:'societas'}),{state:createSocietasFixture()});
 host.step({expectedRevision:0,barrier:1,execution:{equilibrium:{gain:.1,maxLinearMps:.25,maxAngularRadps:2}}},()=>1);
 const observation=host.observe(),g=observation.roster[0],registry=new SharedAnatomyRegistry('w');
 const input=()=>{const view=z.representation(),projection=new m.RepresentationPopulation({worldId:'w',visualAlgorithm:2});projection.apply({view,delta:{schema:1,worldId:'w',tick:view.tick,fromTick:null,created:view.organisms,updated:[],removed:[]}});return {representation:view,observation,projection,barrier:1};};
 const first=input(),id=first.representation.organisms.find(r=>r.kind==='human').id,binding={organismId:id,groupId:g.id,regions:[{regionId:'torso',attachmentId:'body',bodyId:g.bodyIds[0]}]};
 assert.equal(sampleBiologicalRegistry(registry,first,z.biologicalEvents(),{add:[binding]}).rows[0].organismId,id);
 const cp=registry.checkpoint();assert.throws(()=>sampleBiologicalRegistry(registry,{...first,representation:{...first.representation,organisms:first.representation.organisms.filter(x=>x.id!==id)}},z.biologicalEvents(),{retire:[id]}));assert.deepEqual(registry.checkpoint(),cp);
 for(let i=0;i<500&&z.representation().organisms.some(r=>r.id===id);i++)z.step(1);
 const end=input(),history=z.biologicalEvents();assert.ok(history.events.some(e=>e.organismId===id&&e.type==='death'));
 const restored=SharedAnatomyRegistry.restore(cp);assert.deepEqual(sampleBiologicalRegistry(registry,end,history,{retire:[id]}),sampleBiologicalRegistry(restored,end,history,{retire:[id]}));assert.deepEqual(registry.checkpoint(),restored.checkpoint());assert.equal(registry.checkpoint().retired[0].organismId,id);
 assert.deepEqual(host.observe(),observation); // retirement is not physical deletion
});
