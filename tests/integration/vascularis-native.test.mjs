import test from 'node:test';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';
import {connectVascularis} from '../../adapters/hydros/vascularis.mjs';
import {connectPhysicalObservation} from '../../adapters/hydros/physical-observation.mjs';
import {CoupledPhysicalObservationWorld} from '../../src/physical-observation.mjs';
const load=(root,p)=>import(pathToFileURL(resolve(root,p)).href);
const z=[0,0,0],shape=g=>({kind:'box',halfM:[.05,.05+g*.00005,.05]});
function createPulsatioFixture(h,{workUJ=1000000,headPa=1000}={}){
 const reg=new h.HydrosMaterials();for(const [id,density] of [['matrix',2000],['water',1000]])reg.registerSubstance({id,revision:1,properties:{density:{value:density,status:'estimated',source:'synthetic'}},provenance:{kind:'test',source:'synthetic'}});
 // Four boxes in a square: every ring edge has face contact;
 // growth along Y is tangential to every transport interface.
 const rows=[['a',[0,.5,0]],['b',[.1,.5,0]],['c',[.1,.5,.1]],['d',[0,.5,.1]]];
 return h.cinematicaPhysicalWorldPort.create({materialModel:'condensed-rigid-v1',vascularPolicy:[{id:'ring',actorId:'agent',constituent:1,compartments:rows.map(([bodyId])=>({bodyId,role:'tissue',referenceG:0,referencePressurePa:0,stiffnessPaPerG:10,minG:25,maxG:200})),edges:[{id:'ab',a:'a',b:'b',conductanceGPerPaS:.1,maxRateGps:100},{id:'bc',a:'b',b:'c',conductanceGPerPaS:.1,maxRateGps:100},{id:'cd',a:'c',b:'d',conductanceGPerPaS:.1,maxRateGps:100},{id:'da',a:'d',b:'a',conductanceGPerPaS:.1,maxRateGps:100}],pump:{edgeId:'ab',headPa,sampleS:.125,contractSamples:2,relaxSamples:2}}],matter:{registry:reg.snapshot(),materials:['matrix','water'].map(id=>({ref:{id,revision:1},latentUJPerG:null})),slots:rows.map(([id,positionM])=>({id,kind:'bulk',positionM,grams:[[2000,0,0],[0,50,0]],porosity:0,areaM2:1,capacityM3:1})),actors:[{id:'agent',positionM:[0,.5,0],reachM:1,forceN:100,gripN:100,gripFriction:0,torqueNm:10,workUJ}],heatUJ:1e9,gravityMps2:0,handlingUJPerG:10,excavationUJPerG:100,compactionPa:100},bodies:rows.map(([id])=>({id,shape:shape(50),velocityMps:z,angularMomentum:z,orientation:[1,0,0,0],friction:0,restitution:0})),supports:[],actorBindings:[{actorId:'agent',bodyId:'a'}],actorSegments:rows.slice(1).map(([bodyId])=>({actorId:'agent',bodyId}))});
}

test('PULSATIO native plan, prepare, projection, replay and retry',{skip:!process.env.VAS_HYDROS_ROOT||!process.env.VAS_MORPHOS_ROOT},async()=>{
 const h=await load(process.env.VAS_HYDROS_ROOT,'index.js'),m=await load(process.env.VAS_MORPHOS_ROOT,'src/index.js');
 const pw=h.cinematicaPhysicalWorldPort,api=connectVascularis(h),world=new CoupledPhysicalObservationWorld(connectPhysicalObservation(h,m,{observationVersion:5}),{scope:'vas',state:createPulsatioFixture(h)});
 world.step({id:'tick',kind:'advance',expectedRevision:0,durationS:.125,substeps:1,iterations:32,skinM:.001});
 const state=world.nativeState(),p=api.plan(state,'ring');assert.equal(p.native.selected.grams,12);
 const input={state,networkId:'ring',expectedRevision:state.revision,transactionId:'vas-1',proposal:{sourceShape:shape(38),targetShape:shape(62)}};
 const a=api.prepare(input);assert.deepEqual(world.nativeState(),state);assert.equal(a.observation.compartments[1].liquidG,62);assert.ok(a.receipt.result.pumpWorkUJ>0);
 assert.throws(()=>api.prepare({...input,proposal:{...input.proposal,targetShape:shape(50)}}));assert.deepEqual(world.nativeState(),state);
 const committed=world.step(a.command);assert.deepEqual(world.nativeState(),a.state);assert.deepEqual(committed.receipt,a.receipt);
 assert.equal(world.step(a.command).status,'retry');assert.deepEqual(pw.restore(pw.checkpoint(world.nativeState())),world.nativeState());
});

test('PERFUSIO native funded circulation, allocation and METABOLICA read-only packet',{skip:!process.env.VAS_HYDROS_ROOT||!process.env.VAS_MORPHOS_ROOT||!process.env.VAS_ZETA_ROOT},async()=>{
 const h=await load(process.env.VAS_HYDROS_ROOT,'index.js'),m=await load(process.env.VAS_MORPHOS_ROOT,'src/index.js'),zeta=await load(process.env.VAS_ZETA_ROOT,'src/metabolica.mjs');
 const {metabolicPacket}=await import('../../adapters/zeta/metabolica-observation.mjs');
 const pw=h.cinematicaPhysicalWorldPort,cfg=structuredClone(createPulsatioFixture(h).genesis);
 cfg.perfusioPolicy=[{networkId:'ring',regions:['a','b','c','d'].map(bodyId=>({bodyId,initialWorkUJ:0,targetWorkUJ:50000,vitalRateUJPerS:0}))}];
 const api=connectVascularis(h),world=new CoupledPhysicalObservationWorld(connectPhysicalObservation(h,m,{observationVersion:5}),{scope:'prf',state:pw.create(cfg)});
 const initial=world.nativeState(),allocation=api.prepareAllocation({state:initial,networkId:'ring',actorId:'agent',bodyId:'a',direction:'allocate',workUJ:100000,expectedRevision:0,transactionId:'allocate'});
 assert.deepEqual(world.nativeState(),initial);assert.equal(allocation.observation.regionalRemainingUJ,100000);
 world.step(allocation.command);assert.deepEqual(world.nativeState(),allocation.state);
 world.step({id:'tick-prf',kind:'advance',expectedRevision:1,durationS:.125,substeps:1,iterations:32,skinM:.001});
 const state=world.nativeState(),p=api.plan(state,'ring'),q=p.native.selected;
 assert.ok(q.grams>0&&q.pumpWorkUJ>0&&q.transportedWorkUJ>0);
 const prepared=api.prepare({state,networkId:'ring',expectedRevision:state.revision,transactionId:'prf-flow',proposal:{sourceShape:shape(50-q.grams),targetShape:shape(50+q.grams)}});
 assert.deepEqual(world.nativeState(),state);world.step(prepared.command);assert.deepEqual(world.nativeState(),prepared.state);
 const before=world.nativeState(),packet=metabolicPacket({observation:world.observe().observation,binding:{organismId:'human-1',actorId:'agent',bodyId:'a'},scope:'prf',tick:1,barrier:1,attested:true});
 assert.equal(packet.metabolism.vascularNetworks[0].perfusion.regions[1].remainingUJ,q.transportedWorkUJ);
 const cognitive=zeta.observeMetabolica(packet);assert.equal(cognitive.workRemainingUJ,packet.workRemainingUJ);assert.equal(cognitive.regions.length,4);assert.deepEqual(world.nativeState(),before);
 assert.equal(world.step(prepared.command).status,'retry');assert.deepEqual(pw.restore(pw.checkpoint(before)),before);
});

test('REGENERATIO native repair prepare, commit, observation and replay',{skip:!process.env.VAS_HYDROS_ROOT||!process.env.VAS_MORPHOS_ROOT||!process.env.VAS_ZETA_ROOT},async()=>{
 const h=await load(process.env.VAS_HYDROS_ROOT,'index.js'),m=await load(process.env.VAS_MORPHOS_ROOT,'src/index.js'),zeta=await load(process.env.VAS_ZETA_ROOT,'src/metabolica.mjs');
 const {metabolicPacket}=await import('../../adapters/zeta/metabolica-observation.mjs');
 const pw=h.cinematicaPhysicalWorldPort,cfg=structuredClone(createPulsatioFixture(h).genesis);
 cfg.perfusioPolicy=[{networkId:'ring',regions:['a','b','c','d'].map(bodyId=>({bodyId,initialWorkUJ:bodyId==='a'?10000:0,targetWorkUJ:10000,vitalRateUJPerS:0}))}];
 cfg.regeneratioPolicy=[{networkId:'ring',regions:['a','b','c','d'].map(bodyId=>({bodyId,initialDamage:bodyId==='a'?100:0,damagePerUnmetUJ:1,damagePerBrokenLink:1000,repairConstituent:0,repairPointsPerG:10,repairUJPerG:20}))}];
 const api=connectVascularis(h),world=new CoupledPhysicalObservationWorld(connectPhysicalObservation(h,m,{observationVersion:5}),{scope:'reg',state:pw.create(cfg)}),state=world.nativeState();
 const input={state,networkId:'ring',actorId:'agent',from:'b',to:'a',constituent:0,grams:10,proposal:{sourceShape:{kind:'box',halfM:[.05,.05225,.05]},targetShape:{kind:'box',halfM:[.05,.05275,.05]}},expectedRevision:0,transactionId:'repair'};
 assert.equal(api.observeRepair(state,'ring').regions[0].damage,100);
 const a=api.prepareRepair(input);assert.equal(a.receipt.result.repairWorkUJ,200);assert.equal(a.observation.regions[0].damage,0);assert.deepEqual(world.nativeState(),state);
 assert.throws(()=>api.prepareRepair({...input,grams:11}));assert.deepEqual(world.nativeState(),state);
 world.step(a.command);assert.deepEqual(world.nativeState(),a.state);assert.equal(world.step(a.command).status,'retry');
 const packet=metabolicPacket({observation:world.observe().observation,binding:{organismId:'human-1',actorId:'agent',bodyId:'a'},scope:'reg',tick:1,barrier:1,attested:true});
 assert.equal(packet.metabolism.vascularNetworks[0].regeneration.regions[0].damage,0);
 assert.equal(zeta.observeMetabolica(packet).workRemainingUJ,packet.workRemainingUJ);
 assert.deepEqual(pw.restore(pw.checkpoint(a.state)),a.state);
});

test('AETERNITAS native integrity and restoration projection',{skip:!process.env.VAS_HYDROS_ROOT||!process.env.VAS_MORPHOS_ROOT||!process.env.VAS_ZETA_ROOT},async()=>{
 const h=await load(process.env.VAS_HYDROS_ROOT,'index.js'),m=await load(process.env.VAS_MORPHOS_ROOT,'src/index.js'),zeta=await load(process.env.VAS_ZETA_ROOT,'src/metabolica.mjs');
 const {metabolicPacket}=await import('../../adapters/zeta/metabolica-observation.mjs');
 const pw=h.cinematicaPhysicalWorldPort,cfg=structuredClone(createPulsatioFixture(h).genesis);
 cfg.perfusioPolicy=[{networkId:'ring',regions:['a','b','c','d'].map(bodyId=>({bodyId,initialWorkUJ:bodyId==='a'?10000:0,targetWorkUJ:10000,vitalRateUJPerS:0}))}];
 cfg.regeneratioPolicy=[{networkId:'ring',regions:['a','b','c','d'].map(bodyId=>({bodyId,initialDamage:bodyId==='a'?500000:0,damagePerUnmetUJ:1,damagePerBrokenLink:1000,repairConstituent:0,repairPointsPerG:50000,repairUJPerG:20}))}];
 cfg.aeternitasPolicy=[{networkId:'ring',minimumMotorPPM:0,minimumVascularPPM:0,viableIntegrityPPM:800000}];
 const api=connectVascularis(h),world=new CoupledPhysicalObservationWorld(connectPhysicalObservation(h,m,{observationVersion:5}),{scope:'aet',state:pw.create(cfg)}),state=world.nativeState();
 const input={state,networkId:'ring',actorId:'agent',from:'b',to:'a',constituent:0,grams:10,proposal:{sourceShape:{kind:'box',halfM:[.05,.05225,.05]},targetShape:{kind:'box',halfM:[.05,.05275,.05]}},expectedRevision:0,transactionId:'restore'};
 assert.equal(api.observeIntegrity(state,'ring').regions[0].motorPPM,500000);
 const a=api.prepareRestoration(input);assert.equal(a.capacityAfter.regions[0].motorPPM,1000000);assert.deepEqual(world.nativeState(),state);
 world.step(a.command);assert.deepEqual(world.nativeState(),a.state);assert.equal(world.step(a.command).status,'retry');
 const packet=metabolicPacket({observation:world.observe().observation,binding:{organismId:'human-1',actorId:'agent',bodyId:'a'},scope:'aet',tick:1,barrier:1,attested:true});
 assert.equal(packet.metabolism.vascularNetworks[0].aeternitas.regions[0].motorPPM,1000000);
 assert.equal(zeta.observeMetabolica(packet).workRemainingUJ,packet.workRemainingUJ);
 assert.deepEqual(pw.restore(pw.checkpoint(a.state)),a.state);
});

test('ARKHE physical PSI client through authorized COUPLING host, native projection and replay',{skip:!process.env.VAS_HYDROS_ROOT||!process.env.VAS_MORPHOS_ROOT||!process.env.VAS_ARKHE_ROOT},async()=>{
 const h=await load(process.env.VAS_HYDROS_ROOT,'index.js'),m=await load(process.env.VAS_MORPHOS_ROOT,'src/index.js'),client=await load(process.env.VAS_ARKHE_ROOT,'web/js/physical-psi-client.js');
 const {bindPhysicalPsiWorld}=await import('../../adapters/hydros/perturbatio.mjs');
 const pw=h.cinematicaPhysicalWorldPort,cfg=structuredClone(createPulsatioFixture(h).genesis);
 cfg.perturbatioPolicy={initialWorkUJ:100000,costUJPerMs:100,maxRadiusM:1,propagationMps:1,maxDurationMs:1000,maxPhaseDelaySamples:2};
 const state=pw.create(cfg),world=new CoupledPhysicalObservationWorld(connectPhysicalObservation(h,m,{observationVersion:5}),{scope:'psi',state});
 let permitted=false;const host=bindPhysicalPsiWorld(h,world,{authorize:()=>permitted}),api=client.createPhysicalPsiClient(host);
 const input={transactionId:'psi-pulse',expectedRevision:0,originM:[0,.5,0],radiusM:.2,amplitudePPM:1000000,durationMs:500};
 await assert.rejects(api.emit(input),/host denied/);assert.deepEqual(world.nativeState(),state);
 permitted=true;const r=await api.emit(input);assert.equal(r.status,'committed');assert.equal(r.receipt.result.pulse.workUJ,50000);assert.equal(r.observation.externalRemainingUJ,50000);
 assert.equal(world.observe().observation.actors[0].metabolism.vascularNetworks[0].perturbation.regions[0].exposurePPM,1000000);
 assert.equal((await api.emit(input)).status,'retry');assert.equal((await api.observe()).externalRemainingUJ,50000);
 const bridge=connectVascularis(h),s=world.nativeState(),o=bridge.observe(s,'ring');
 const topology=bridge.prepareReconfiguration({state:s,networkId:'ring',actorId:'agent',edges:o.edges.map(e=>({edgeId:e.id,a:e.b,b:e.a})),expectedRevision:s.revision,transactionId:'reconfigure'});
 assert.equal(topology.observation.topologyRevision,1);assert.deepEqual(world.nativeState(),s);world.step(topology.command);assert.deepEqual(world.nativeState(),topology.state);
 assert.deepEqual(pw.restore(pw.checkpoint(world.nativeState())),world.nativeState());
});
