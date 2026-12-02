import test from 'node:test';import assert from 'node:assert/strict';import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';
import {connectAnatomyAdmission} from '../../adapters/hydros/anatomy-admission.mjs';
import {connectPhysicalObservation} from '../../adapters/hydros/physical-observation.mjs';
import {CoupledPhysicalObservationWorld} from '../../src/physical-observation.mjs';
const load=(root,file)=>import(pathToFileURL(resolve(root,file)).href);
test('ONT-C01 wolf reference four branches: native stock admission, refusal, replay and release preserving material',async()=>{
 const h=await load(process.env.ONT_HYDROS_ROOT,'index.js'),m=await load(process.env.ONT_MORPHOS_ROOT,'src/index.js'),reg=new h.HydrosMaterials();
 reg.registerSubstance({id:'solid',revision:1,properties:{density:{value:2000,status:'estimated',source:'test'}},provenance:{kind:'test',source:'test'}});
 const z=[0,0,0],points=[['trunk',[0,.5,0]],['limb-a',[.1,.5,0]],['limb-b',[-.1,.5,0]],['limb-c',[0,.5,.1]],['limb-d',[0,.5,-.1]]];
 const cfg={matter:{registry:reg.snapshot(),materials:[{ref:{id:'solid',revision:1},latentUJPerG:null}],slots:points.map(([id,positionM])=>({id,kind:'bulk',positionM,grams:[[2000,0,0]],porosity:0,areaM2:1,capacityM3:1})),actors:[{id:'one',positionM:[0,.5,0],reachM:3,forceN:100,gripN:100,gripFriction:.5,torqueNm:10,workUJ:1e8}],heatUJ:1e9,gravityMps2:0,handlingUJPerG:10,excavationUJPerG:100,compactionPa:100},bodies:[],supports:[],actorBindings:[],actorSegments:[]};
 const pw=h.cinematicaPhysicalWorldPort,state=pw.create(cfg),saved=structuredClone(state),graph=m.anatomicalCirculation('wolf'),regions=['body','leg0','leg1','leg2','leg3'];
 const reference={graph,actorId:'one',primaryRegionId:'body',segments:regions.map((regionId,i)=>({regionId,attachmentId:regionId,stockId:points[i][0],solidVolumeM3:.001,shapeKind:'box',aspect:[1,1,1]})),joints:regions.slice(1).map((regionId,i)=>({id:'j'+i,fromRegionId:'body',toRegionId:regionId,maxGapM:.01,maxForceN:100,maxTorqueNm:10}))};
 const api=connectAnatomyAdmission(h,m),input={worldId:'ont',state,expectedRevision:0,transactionId:'admit',reference};
 const bad=structuredClone(reference);bad.segments[0].solidVolumeM3=.002;assert.throws(()=>api.prepare({...input,reference:bad}),/volume mismatch/);assert.deepEqual(state,saved);
 const p=api.prepare(input);assert.equal(p.status,'prepared-not-published');assert.equal(p.anatomy.bodies.length,5);assert.equal(p.anatomy.joints.length,4);assert.equal(p.state.locomotion,undefined);assert.deepEqual(state,saved);
 const bridge=connectPhysicalObservation(h,m,{observationVersion:5}),world=new CoupledPhysicalObservationWorld(bridge,{scope:'ont',state}),out=world.step(p.command);assert.deepEqual(world.nativeState(),p.state);assert.deepEqual(out.receipt,p.receipt);assert.equal(world.step(p.command).status,'retry');assert.deepEqual(pw.restore(pw.checkpoint(p.state)),p.state);
 assert.throws(()=>world.step({id:'premature-release',kind:'release-anatomy',expectedRevision:1,actor:'one'}));assert.deepEqual(world.nativeState(),p.state);
 for(const j of p.proposal.joints)world.step({id:'detach-'+j.id,kind:'detach-joint',expectedRevision:world.nativeState().revision,actor:'one',jointId:j.id});
 const before=world.nativeState();world.step({id:'release',kind:'release-anatomy',expectedRevision:before.revision,actor:'one'});assert.deepEqual(world.nativeState().mechanics.bodies,before.mechanics.bodies);assert.deepEqual(pw.audit(world.nativeState()).constituentG,[10000]);assert.deepEqual(pw.restore(pw.checkpoint(world.nativeState())),world.nativeState());
});

test('ONT-C02 funded native creation, optional anatomy, zero-funding account, rollback and replay',async()=>{
 const {connectFundedActorCreation}=await import('../../adapters/hydros/funded-actor.mjs');
 const h=await load(process.env.ONT_HYDROS_ROOT,'index.js'),m=await load(process.env.ONT_MORPHOS_ROOT,'src/index.js'),reg=new h.HydrosMaterials();
 reg.registerSubstance({id:'solid',revision:1,properties:{density:{value:2000,status:'estimated',source:'test'}},provenance:{kind:'test',source:'synthetic'}});
 const points=[['donor',[-.5,.5,0]],['trunk',[0,.5,0]],['limb',[.1,.5,0]],['free',[2,.5,0]],['far',[2.5,.5,0]]],shape={kind:'box',halfM:[.05,.05,.05]};
 const cfg={matter:{registry:reg.snapshot(),materials:[{ref:{id:'solid',revision:1},latentUJPerG:null}],slots:points.map(([id,positionM])=>({id,kind:'bulk',positionM,grams:[[2000,0,0]],porosity:0,areaM2:1,capacityM3:1})),actors:[{id:'one',positionM:[-.5,.5,0],reachM:3,forceN:100,gripN:100,gripFriction:.5,torqueNm:10,workUJ:1e8}],heatUJ:1e9,gravityMps2:0,handlingUJPerG:10,excavationUJPerG:100,compactionPa:100},bodies:[],supports:[],actorBindings:[],actorSegments:[]};
 const pw=h.cinematicaPhysicalWorldPort,s=pw.create(cfg),state=pw.step(s,{id:'admit-donor',kind:'admit-anatomy',expectedRevision:0,actor:'one',primaryBodyId:'donor',segments:[{id:'donor',shape}],joints:[]}).state,saved=structuredClone(state);
 const graph=m.anatomicalCirculation('wolf'),reference={graph,actorId:'child',primaryRegionId:'body',segments:[['body','trunk'],['leg0','limb']].map(([regionId,stockId])=>({regionId,attachmentId:regionId,stockId,solidVolumeM3:.001,shapeKind:'box',aspect:[1,1,1]})),joints:[{id:'j-child',fromRegionId:'body',toRegionId:'leg0',maxGapM:.01,maxForceN:100,maxTorqueNm:10}]};
 const newActor={id:'child',positionSlotId:'trunk',reachM:2,forceN:100,gripN:100,gripFriction:.5,torqueNm:10},funding={fromActorId:'one',workUJ:20000000},api=connectFundedActorCreation(h,m),input={worldId:'ont',state,expectedRevision:1,transactionId:'create-child',newActor,funding,reference};
 const late=structuredClone(reference);late.segments[1].stockId='far';assert.throws(()=>api.prepare({...input,reference:late}),/contact|reach/);assert.deepEqual(state,saved);
 for(const bad of [{funding:{...funding,workUJ:100000001}},{newActor:{...newActor,workUJ:1}},{newActor:{...newActor,id:'one'}},{expectedRevision:0}]){assert.throws(()=>api.prepare({...input,...bad}));assert.deepEqual(state,saved);}
 const p=api.prepare(input);assert.equal(p.status,'prepared-not-published');assert.equal(p.anatomy.bodies.length,2);assert.equal(p.receipt.result.funding.transferredUJ,20000000);assert.deepEqual(state,saved);
 const world=new CoupledPhysicalObservationWorld(connectPhysicalObservation(h,m,{observationVersion:5}),{scope:'ont',state}),out=world.step(p.command);assert.deepEqual(out.receipt,p.receipt);assert.deepEqual(world.nativeState(),p.state);assert.equal(world.step(p.command).status,'retry');
 assert.throws(()=>world.step({...p.command,funding:{...funding,workUJ:1}}));assert.deepEqual(world.nativeState(),p.state);assert.deepEqual(pw.restore(pw.checkpoint(p.state)),p.state);
 const q=api.prepare({...input,state:p.state,expectedRevision:2,transactionId:'create-unbound',newActor:{...newActor,id:'unbound',positionSlotId:'free'},funding:{...funding,workUJ:0},reference:null});
 assert.equal(q.anatomy,null);assert.equal(q.receipt.result.mechanicallyBound,false);assert.deepEqual(q.state.mechanics.bodies,p.state.mechanics.bodies);
 world.step(q.command);assert.deepEqual(world.nativeState(),q.state);assert.equal(q.observation.actors.find(a=>a.id==='unbound').mechanicalBodyId,null);assert.deepEqual(pw.restore(pw.checkpoint(q.state)),q.state);
});

test('ONT-C01 explicit native hinge/slider and passive four-branch anatomy',async()=>{
 const h=await load(process.env.ONT_HYDROS_ROOT,'index.js'),m=await load(process.env.ONT_MORPHOS_ROOT,'src/index.js'),reg=new h.HydrosMaterials();
 reg.registerSubstance({id:'solid',revision:1,properties:{density:{value:2000,status:'estimated',source:'test'}},provenance:{kind:'test',source:'test'}});
 const z=[0,0,0],points=[['trunk',[0,.5,0]],['limb-a',[.1,.5,0]],['limb-b',[-.1,.5,0]],['limb-c',[0,.5,.1]],['limb-d',[0,.5,-.1]]];
 const cfg={matter:{registry:reg.snapshot(),materials:[{ref:{id:'solid',revision:1},latentUJPerG:null}],slots:points.map(([id,positionM])=>({id,kind:'bulk',positionM,grams:[[2000,0,0]],porosity:0,areaM2:1,capacityM3:1})),actors:[{id:'one',positionM:[0,.5,0],reachM:3,forceN:100,gripN:100,gripFriction:.5,torqueNm:10,workUJ:1e8}],heatUJ:1e9,gravityMps2:0,handlingUJPerG:10,excavationUJPerG:100,compactionPa:100},bodies:[],supports:[],actorBindings:[],actorSegments:[]};
 const pw=h.cinematicaPhysicalWorldPort,state=pw.create(cfg),saved=structuredClone(state),graph=m.anatomicalCirculation('wolf'),regions=['body','leg0','leg1','leg2','leg3'];
 const reference={graph,actorId:'one',primaryRegionId:'body',segments:regions.map((regionId,i)=>({regionId,attachmentId:regionId,stockId:points[i][0],solidVolumeM3:.001,shapeKind:'box',aspect:[1,1,1]})),joints:regions.slice(1).map((regionId,i)=>({id:'j'+i,fromRegionId:'body',toRegionId:regionId,maxGapM:.01,maxForceN:100,maxTorqueNm:10}))};
 Object.assign(reference.joints[0],{kind:'hinge',axisWorld:[0,1,0],min:-.2,max:.2,limitTolerance:.005,maxAxisErrorRad:.1});Object.assign(reference.joints[1],{kind:'slider',axisWorld:[1,0,0],min:-.01,max:.02,limitTolerance:.001,maxAxisErrorRad:.1});
 const api=connectAnatomyAdmission(h,m),input={worldId:'ont',state,expectedRevision:0,transactionId:'admit',reference};
 const bad=structuredClone(reference);bad.segments[0].solidVolumeM3=.002;assert.throws(()=>api.prepare({...input,reference:bad}),/volume mismatch/);assert.deepEqual(state,saved);
 const p=api.prepare(input);assert.equal(p.status,'prepared-not-published');assert.equal(p.anatomy.bodies.length,5);assert.equal(p.anatomy.joints.length,4);assert.equal(p.anatomy.joints.find(j=>j.id==='j0').native.kind,'hinge');assert.equal(p.anatomy.joints.find(j=>j.id==='j1').native.kind,'slider');assert.equal(p.state.locomotion,undefined);assert.deepEqual(state,saved);
 const bridge=connectPhysicalObservation(h,m,{observationVersion:5}),world=new CoupledPhysicalObservationWorld(bridge,{scope:'ont',state}),out=world.step(p.command);assert.deepEqual(world.nativeState(),p.state);assert.deepEqual(out.receipt,p.receipt);assert.equal(world.step(p.command).status,'retry');assert.deepEqual(pw.restore(pw.checkpoint(p.state)),p.state);
 assert.throws(()=>world.step({id:'premature-release',kind:'release-anatomy',expectedRevision:1,actor:'one'}));assert.deepEqual(world.nativeState(),p.state);
 for(const j of p.proposal.joints)world.step({id:'detach-'+j.id,kind:'detach-joint',expectedRevision:world.nativeState().revision,actor:'one',jointId:j.id});
 const before=world.nativeState();world.step({id:'release',kind:'release-anatomy',expectedRevision:before.revision,actor:'one'});assert.deepEqual(world.nativeState().mechanics.bodies,before.mechanics.bodies);assert.deepEqual(pw.audit(world.nativeState()).constituentG,[10000]);assert.deepEqual(pw.restore(pw.checkpoint(world.nativeState())),world.nativeState());
});
