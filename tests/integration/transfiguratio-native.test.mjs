import test from 'node:test';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';
import {connectTransfiguratio} from '../../adapters/hydros/transfiguratio.mjs';
import {connectPhysicalObservation} from '../../adapters/hydros/physical-observation.mjs';
import {CoupledPhysicalObservationWorld} from '../../src/physical-observation.mjs';
const load=(root,p)=>import(pathToFileURL(resolve(root,p)).href);
const z=[0,0,0],shape={kind:'box',halfM:[.125,.125,.125]};
function fixture(h,pw,{moving=false,reserved=false}={}){
 const reg=new h.HydrosMaterials();reg.registerSubstance({id:'matrix',revision:1,properties:{density:{value:2000,status:'estimated',source:'synthetic'}},provenance:{kind:'test',source:'synthetic'}});
 const rows=[['a',[0,.5,0]],['b',[.25,.5,0]],['c',[.5,.5,0]]];
 return pw.create({materialModel:'condensed-rigid-v1',...(reserved?{vascularPolicy:[{id:'ring',actorId:'agent',constituent:0,compartments:['b','c'].map(bodyId=>({bodyId,role:'tissue',referenceG:0,referencePressurePa:0,stiffnessPaPerG:10,minG:0,maxG:200})),edges:[{id:'bc',a:'b',b:'c',conductanceGPerPaS:.1,maxRateGps:100}]}]}:{}),matter:{registry:reg.snapshot(),materials:[{ref:{id:'matrix',revision:1},latentUJPerG:null}],slots:rows.map(([id,positionM])=>({id,kind:'bulk',positionM,grams:[[31250,0,0]],porosity:0,areaM2:1,capacityM3:1})),actors:[{id:'agent',positionM:[0,.5,0],reachM:1,forceN:100,gripN:100,gripFriction:0,torqueNm:10,workUJ:1000000}],heatUJ:1e9,gravityMps2:10,handlingUJPerG:10,excavationUJPerG:100,compactionPa:100},bodies:rows.map(([id])=>({id,shape,velocityMps:moving&&id==='b'?[.01,0,0]:z,angularMomentum:z,orientation:[1,0,0,0],friction:0,restitution:0})),supports:[],actorBindings:[{actorId:'agent',bodyId:'a'}],actorSegments:rows.slice(1).map(([bodyId])=>({actorId:'agent',bodyId}))});
}
const cmd=(s,id,kind,p)=>({id,kind,expectedRevision:s.revision,...p});
function joints(pw,s){for(const [a,b] of [['a','b'],['b','c']])s=pw.step(s,cmd(s,'joint-'+a,'attach-joint',{actor:'agent',a,b,jointId:'joint-'+a,jointKind:'ball',contactIndex:'centroid',maxGapM:.01,maxForceN:100,maxTorqueNm:10})).state;return s;}
const split=(s,i=1,axis=0)=>cmd(s,'split-'+i,'split-anatomical-body',{actor:'agent',bodyId:'b',newBodyId:'child-'+i,seamJointId:'seam-'+i,axis});
const merge=(s,i=1)=>cmd(s,'merge-'+i,'merge-anatomical-bodies',{actor:'agent',bodyId:'b',otherBodyId:'child-'+i,seamJointId:'seam-'+i});

test('TRANSFIGURATIO: native subdivision and fusion through coupled projection, atomic revision and replay',{skip:!process.env.VAS_HYDROS_ROOT||!process.env.VAS_MORPHOS_ROOT},async()=>{
 const h=await load(process.env.VAS_HYDROS_ROOT,'index.js'),m=await load(process.env.VAS_MORPHOS_ROOT,'src/index.js'),pw=h.cinematicaPhysicalWorldPort;
 const s=joints(pw,fixture(h,pw)),world=new CoupledPhysicalObservationWorld(connectPhysicalObservation(h,m,{observationVersion:5}),{scope:'trf',state:s}),api=connectTransfiguratio(h,m);
 const input={worldId:'trf',state:s,expectedRevision:s.revision,transactionId:'split',actorId:'agent',bodyId:'b',newBodyId:'child-1',seamJointId:'seam-1',axis:0};
 const a=api.prepareSplit(input);assert.deepEqual(world.nativeState(),s);assert.ok(a.anatomy.bodyIds.includes('child-1'));
 assert.throws(()=>api.prepareSplit({...input,expectedRevision:s.revision-1}),/identity/);
 world.step(a.command,{includeContacts:false});assert.deepEqual(world.nativeState(),a.state);assert.equal(world.step(a.command).status,'retry');
 const b=api.prepareMerge({worldId:'trf',state:a.state,expectedRevision:a.state.revision,transactionId:'merge',actorId:'agent',bodyId:'b',otherBodyId:'child-1',seamJointId:'seam-1'});
 assert.ok(!b.anatomy.bodyIds.includes('child-1'));world.step(b.command,{includeContacts:false});assert.deepEqual(world.nativeState(),b.state);
 assert.deepEqual(b.state.mechanics.bodies,s.mechanics.bodies);assert.deepEqual(pw.restore(pw.checkpoint(b.state)),b.state);
});

function vascularFixture(h,pw){
 const cfg=structuredClone(fixture(h,pw).genesis),reg=h.HydrosMaterials.restore(cfg.matter.registry);
 reg.registerSubstance({id:'water',revision:1,properties:{density:{value:1000,status:'estimated',source:'synthetic'}},provenance:{kind:'test',source:'synthetic'}});
 cfg.matter.registry=reg.snapshot();cfg.matter.materials.push({ref:{id:'water',revision:1},latentUJPerG:null});cfg.matter.gravityMps2=0;
 cfg.matter.slots=cfg.matter.slots.map(x=>({...x,grams:x.id==='b'?[[15626,0,0],[0,7812,0]]:x.id==='c'?[[19250,0,0],[0,6000,0]]:[[31250,0,0],[0,0,0]]}));
 cfg.vascularPolicy=[{id:'blood',actorId:'agent',constituent:1,compartments:['b','c'].map(bodyId=>({bodyId,role:'tissue',referenceG:0,referencePressurePa:0,stiffnessPaPerG:1,minG:0,maxG:20000})),edges:[{id:'bc',a:'b',b:'c',conductanceGPerPaS:.1,maxRateGps:100}]}];
 return joints(pw,pw.create(cfg));
}

test('TRANSFIGURATIO: passive vascular compartment split/fusion through native projection',{skip:!process.env.VAS_HYDROS_ROOT||!process.env.VAS_MORPHOS_ROOT},async()=>{
 const h=await load(process.env.VAS_HYDROS_ROOT,'index.js'),m=await load(process.env.VAS_MORPHOS_ROOT,'src/index.js'),pw=h.cinematicaPhysicalWorldPort;
 const s=vascularFixture(h,pw),world=new CoupledPhysicalObservationWorld(connectPhysicalObservation(h,m,{observationVersion:5}),{scope:'trf-vas',state:s}),api=connectTransfiguratio(h,m);
 const a=api.prepareSplit({worldId:'trf-vas',state:s,expectedRevision:s.revision,transactionId:'split',actorId:'agent',bodyId:'b',newBodyId:'child-1',seamJointId:'seam-1',axis:0,vascularPartition:{networkId:'blood',seamEdgeId:'seam-flow',childEdgeIds:['bc'],conductanceGPerPaS:.1,maxRateGps:100}});
 assert.deepEqual(world.nativeState(),s);world.step(a.command,{includeContacts:false});assert.deepEqual(world.nativeState(),a.state);
 const network=world.observe().observation.actors[0].metabolism.vascularNetworks[0];assert.equal(network.compartments.length,3);assert.ok(network.compartments.some(c=>c.bodyId==='child-1'));
 const b=api.prepareMerge({worldId:'trf-vas',state:a.state,expectedRevision:a.state.revision,transactionId:'merge',actorId:'agent',bodyId:'b',otherBodyId:'child-1',seamJointId:'seam-1'});
 world.step(b.command,{includeContacts:false});assert.deepEqual(world.nativeState(),b.state);assert.deepEqual(h.vascularisPort.observe(b.state,'blood'),h.vascularisPort.observe(s,'blood'));assert.deepEqual(pw.restore(pw.checkpoint(b.state)),b.state);
});
