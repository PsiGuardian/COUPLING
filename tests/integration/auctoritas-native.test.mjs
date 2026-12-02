import test from 'node:test';import assert from 'node:assert/strict';
import * as h from '../../../HYDROS/index.js';
import {ZetaGameBridge} from '../../../ZETA/src/game-bridge.js';
import {SharedMechanics,connectSharedMechanics} from '../../adapters/hydros/shared-mechanics.mjs';
import {sharedLocomotionBatch} from '../../adapters/zeta/auctoritas-batch.mjs';
test('AUCTORITAS shared native proxy world: consume measured positions, no ecological second movement, replay',()=>{
 const np=h.naturaPort,port={version:h.HYDROS_PORT_VERSION,implementationVersion:h.HYDROS_VERSION,SOLIDS:h.SOLIDS,DESIGN_SPACE:h.DESIGN_SPACE,PROBE_HEAT_J:h.PROBE_HEAT_J,REFERENCE_FLUID:h.REFERENCE_FLUID,normalizeDesign:h.normalizeDesign,designId:h.designId,designInputs:h.designInputs,evaluateDesign:h.evaluateDesign,probeFluid:h.probeFluid,validateFluid:h.validateFluid,createMatter:x=>new h.HydrosMatter(x),restoreMatter:(x,s)=>h.HydrosMatter.restore(x,s),metabolism:h.metabolicPort,biosphere:h.biospherePort,natura:np,wildlife:h.wildlifePort,portableFood:h.portableFoodPort,edibleTissue:h.edibleTissuePort,kinesis:h.kinesisPort};
 // Wrap only legacy movement calls with throwing guards; all other ecological
 // queries and material/biological resources are the actual HYDROS ports.
 const forbidden=()=>{throw Error('legacy displacement called');},physicsPort={...port,natura:{...np,move:forbidden},wildlife:{...h.wildlifePort,move:forbidden}};
 const config={biology:'vita-v1',fauna:'fauna-v1',physiology:'physiologia-v1',metabolism:'metabolismos-v1',biosphere:'biosphera-v1',natura:'natura-v2',locomotionAuthority:'external-v1',seed:27,width:12,height:12,initialPopulation:4,maxPopulation:80,maxTicks:256};
 const z=new ZetaGameBridge({worldId:'w',config},{physicsPort}),first=z.representation(),zero=[0,0,0];
 // Reduced inertial proxies for every founder, not anatomical bodies or locomotor controllers.
 const chosen=first.organisms.find(a=>a.kind==='human'&&np.path(config,a.body.position,{x:a.body.position.x+.01,z:a.body.position.z},1.8).accepted);assert.ok(chosen);
 const bindings=first.organisms.map((a,i)=>({organismId:a.id,groupId:'g'+i,bodyId:'b'+i}));
 const bodies=first.organisms.map((a,i)=>({id:bindings[i].bodyId,positionM:[a.body.position.x,a.body.position.y??0,a.body.position.z],shape:{kind:'sphere',radiusM:.01},massKg:1,fixed:false,velocityMps:a.id===chosen.id?[.25,0,0]:zero,angularMomentum:zero,orientation:[1,0,0,0],friction:0,restitution:0}));
 const groups=bindings.map(b=>({id:b.groupId,bodyIds:[b.bodyId],contractions:[]}));
 assert.ok(groups.length>16&&groups.length<=h.multitudoLimits.members);const cin=h.cinematicaPort.create({populationProfile:h.multitudoPort.profile,gravityMps2:zero,bodies,actuators:[]}),shared=connectSharedMechanics(h,{mode:'autonomia'}),host=new SharedMechanics(shared,{state:cin,groups});
 const batch=(z,host)=>sharedLocomotionBatch({representation:z.representation(),locomotion:z.locomotion(),observation:host.observe(),bindings,scope:'w:mechanics',offsetM:zero,calibrated:true});
 const start=z.checkpoint();assert.throws(()=>z.step(1),/AUCTORITAS/);assert.deepEqual(z.checkpoint(),start);
 const a=batch(z,host),r=z.stepWithExternalLocomotion(a);assert.equal(r.tick,1);assert.ok(r.locomotion.intents.length>0);
 const state=z.checkpoint(),phys=host.checkpoint(),u=ZetaGameBridge.restore(state,{physicsPort}),v=SharedMechanics.restore(shared,phys);
 const advance=host=>host.step({expectedRevision:0,barrier:1,execution:{durationS:.004,actuationSteps:2,iterations:48,skinM:.001,observeMobileReactions:true}},()=>1);
 assert.deepEqual(advance(host),advance(v));
 const b=batch(z,host),before=z.checkpoint();assert.throws(()=>z.stepWithExternalLocomotion({...b,revision:0}));assert.deepEqual(z.checkpoint(),before);
 const output=z.stepWithExternalLocomotion(b),replay=u.stepWithExternalLocomotion(batch(u,v));assert.deepEqual(output,replay);assert.deepEqual(z.checkpoint(),u.checkpoint());
 const receipt=output.locomotion.outcomes.find(x=>x.organismId===chosen.id);assert.ok(receipt.distanceM>0);
 const rows=new Map(z.representation().organisms.map(a=>[a.id,a]));for(const q of b.rows){const p=rows.get(q.organismId)?.body.position;if(p)assert.deepEqual(p,q.position);}
 assert.equal(output.locomotion.outcomes.filter(r=>r.command?.admission==='admitted').length,0);
 console.log('AUCTORITAS_NATIVE '+JSON.stringify({organisms:b.rows.length,measuredM:receipt.distanceM,revision:b.revision,intentions:output.locomotion.intents.length,replay:true}));
});
