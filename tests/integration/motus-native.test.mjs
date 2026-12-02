import test from 'node:test';import assert from 'node:assert/strict';import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';
import {connectMechanicalAnatomy} from '../../adapters/hydros/mechanical-anatomy.mjs';
import {connectPhysicalObservation} from '../../adapters/hydros/physical-observation.mjs';
import {CoupledPhysicalObservationWorld} from '../../src/physical-observation.mjs';
import {materialLocomotionBatch} from '../../adapters/zeta/motus.mjs';
const load=(root,file)=>import(pathToFileURL(resolve(root,file)).href);
test('MOTUS native v5 controller receipt, work ledger and projected anatomy',async()=>{
 const root=process.env.HC_HYDROS_ROOT,h=await load(root,'index.js'),m=await load(process.env.HC_MORPHOS_ROOT,'src/index.js'),{createArticulatioFixture}=await load(root,'examples/articulatio-fixture.js');
 const f=createArticulatioFixture({aequilibrium:{stanceYawScale:.25}}),mech=f.event.mechanics,reg=new h.HydrosMaterials(),mobile=mech.bodies.filter(b=>!b.fixed),z=[0,0,0];
 for(const b of mobile){const volume=8*b.shape.halfM.reduce((a,x)=>a*x,1);reg.registerSubstance({id:b.id,revision:1,properties:{density:{value:b.massKg/volume,status:'estimated',source:'synthetic'}},provenance:{kind:'test',source:'synthetic'}});}
 const cfg={matter:{registry:reg.snapshot(),materials:mobile.map(b=>({ref:{id:b.id,revision:1},latentUJPerG:null})),slots:mobile.map((b,i)=>({id:b.id,kind:'bulk',positionM:b.positionM,grams:mobile.map((_,j)=>i===j?[b.massKg*1000,0,0]:z),porosity:0,areaM2:1,capacityM3:1})),actors:[{id:'agent',positionM:mobile.find(b=>b.id==='pelvis').positionM,reachM:2,forceN:400,gripN:200,gripFriction:1,torqueNm:100,workUJ:5e10}],heatUJ:1e13,gravityMps2:10,handlingUJPerG:10,excavationUJPerG:100,compactionPa:100},bodies:mobile,supports:mech.bodies.filter(b=>b.fixed),actorBindings:[{actorId:'agent',bodyId:'pelvis'}],actorSegments:mobile.filter(b=>b.id!=='pelvis').map(b=>({actorId:'agent',bodyId:b.id}))};
 const pw=h.cinematicaPhysicalWorldPort,bridge=connectPhysicalObservation(h,m,{observationVersion:5}),world=new CoupledPhysicalObservationWorld(bridge,{scope:'hc',state:pw.create(cfg)}),hc=connectMechanicalAnatomy(h,m);
 const step=(id,kind,args)=>world.step({id,kind,expectedRevision:world.nativeState().revision,...args});
 for(const j of mech.joints)step(j.id,'attach-joint',{actor:'agent',a:j.a,b:j.b,jointId:j.id,jointKind:j.kind,contactIndex:'centroid',axisWorld:j.axisALocal,min:j.min,max:j.max,limitTolerance:j.limitTolerance,maxAxisErrorRad:j.maxAxisErrorRad,maxGapM:j.maxGapM,maxForceN:j.maxForceN,maxTorqueNm:j.maxTorqueNm,maxMotorEffort:j.maxMotorEffort});
 const read=()=>{const state=world.nativeState();return hc.observe({worldId:'hc',state,actorId:'agent',expectedRevision:state.revision});};
 const initial=read();assert.equal(initial.bodies.length,9);assert.equal(initial.regions,null);
 step('bind','bind-locomotion',{actor:'agent',profile:f.event.profile,config:f.config});
 const p=f.event.profile,before=world.nativeState(),cmd={id:'go',kind:'advance',expectedRevision:before.revision,durationS:p.sampleS,substeps:p.actuationSteps,iterations:p.iterations,skinM:p.skinM,equilibrium:{gain:.1,maxLinearMps:.25,maxAngularRadps:2}};
 const previous=world.observe().observation;
 const id='w:human:1',representation={schema:1,worldId:'w',tick:1,organisms:[{id,kind:'human'}]},locomotion={version:1,worldId:'w',scope:'hc',tick:0,revision:previous.revision,intents:[{id:id+':locomotion:1',organismId:id}]},bindings=[{organismId:id,actorId:'agent',bodyId:'pelvis'}];
 const expected=pw.step(before,cmd),out=world.step(cmd),after=world.nativeState();
 const data=materialLocomotionBatch({representation,locomotion,observation:out.observation,previous,transition:out,command:cmd,bindings,scope:'hc',offsetM:z,calibrated:true,barrier:1});
 assert.equal(data.batch.rows[0].command.status,'unobserved');assert.equal(data.mechanical[0].controllerSample.tick,1);assert.equal(data.mechanical[0].controllerSample.workUJ,out.receipt.result.locomotion[0].workUJ);
 assert.equal(data.mechanical[0].actorDebitUJ,previous.actors[0].workRemainingUJ-out.observation.actors[0].workRemainingUJ);
 console.log('MOTUS_NATIVE '+JSON.stringify(data.mechanical[0]));assert.deepEqual(after,expected.state);assert.equal(out.receipt.result.locomotion.length,1);assert.equal(after.locomotion[0].controller.event.tick,1);
 const observed=read();assert.equal(observed.physicalRevision,after.revision);assert.deepEqual(world.nativeState(),after);assert.throws(()=>hc.observe({worldId:'hc',state:after,actorId:'agent',expectedRevision:before.revision}),/revision/);
 const restored=pw.restore(pw.checkpoint(after));assert.deepEqual(hc.observe({worldId:'hc',state:restored,actorId:'agent',expectedRevision:restored.revision}),observed);
 step('unbind','unbind-locomotion',{actor:'agent'});assert.deepEqual(world.nativeState().mechanics.bodies,after.mechanics.bodies);assert.equal(read().bodies.length,9);
});
