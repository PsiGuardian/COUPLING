import test from 'node:test';import assert from 'node:assert/strict';
import * as h from '../../../HYDROS/index.js';
import * as m from '../../../MORPHOS/src/index.js';
import {connectPhysicalObservation} from '../../adapters/hydros/physical-observation.mjs';
import {CoupledPhysicalObservationWorld} from '../../src/physical-observation.mjs';
import {prepareResourceAcquisition} from '../../adapters/zeta/subsistentia-resource.mjs';
test('SUB native local water acquisition conserves constituent mass; no biological credit, replay exact',()=>{
 const reg=new h.HydrosMaterials();for(const [id,density] of [['rock',2000],['water',1000]])reg.registerSubstance({id,revision:1,properties:{density:{value:density,status:'estimated',source:'test'}},provenance:{kind:'test',source:'test'}});
 const z=[0,0,0],slot=(id,kind,positionM,rock,water)=>({id,kind,positionM,grams:[[rock,0,0],[0,water,0]],porosity:0,areaM2:1,capacityM3:1});
 const pw=h.cinematicaPhysicalWorldPort,initial=pw.create({matter:{registry:reg.snapshot(),materials:[{ref:{id:'rock',revision:1},latentUJPerG:null},{ref:{id:'water',revision:1},latentUJPerG:2000000000}],slots:[slot('root','bulk',z,2000,0),slot('spring','vessel',[.5,0,0],0,1000),slot('cup','vessel',[-.5,0,0],0,0)],actors:[{id:'actor',positionM:z,reachM:1,forceN:1000,gripN:2000,gripFriction:.5,torqueNm:100,workUJ:1e10}],heatUJ:1e13,gravityMps2:0,handlingUJPerG:10,excavationUJPerG:100,compactionPa:100},bodies:[{id:'root',velocityMps:z,angularMomentum:z,orientation:[1,0,0,0],shape:{kind:'box',halfM:[.05,.05,.05]},friction:.5,restitution:0}],supports:[],actorBindings:[{actorId:'actor',bodyId:'root'}]});
 const bridge=connectPhysicalObservation(h,m,{observationVersion:5}),a=new CoupledPhysicalObservationWorld(bridge,{scope:'w',state:initial}),b=new CoupledPhysicalObservationWorld(bridge,{scope:'w',state:pw.restore(pw.checkpoint(initial))});
 const organismId='w:human:1',binding={organismId,actorId:'actor',bodyId:'root'},site={id:'water-1',kind:'water'},association={scope:'w',tick:1,revision:0,organismId,siteId:site.id,kind:'water',slotId:'spring',destinationSlotId:'cup',materialRef:{id:'water',revision:1},phase:'liquid'},input={scope:'w',tick:1,revision:0,operationId:'sub-water',binding,site,association,grams:100,attested:true};
 const before=a.nativeState();assert.throws(()=>prepareResourceAcquisition(a,{...input,grams:1001}));assert.throws(()=>prepareResourceAcquisition(a,{...input,attested:false}));assert.deepEqual(a.nativeState(),before);
 const r=prepareResourceAcquisition(a,input);assert.equal(r.grams,100);assert.equal(r.workUJ,1000);assert.equal(r.ingestionConfirmed,false);assert.equal(r.biologicalCreditAuthorized,false);
 assert.deepEqual(r,prepareResourceAcquisition(b,input));assert.deepEqual(a.nativeState(),b.nativeState());assert.deepEqual(pw.audit(initial).constituentG,pw.audit(a.nativeState()).constituentG);
 assert.throws(()=>prepareResourceAcquisition(a,input));assert.deepEqual(a.nativeState(),b.nativeState());
 console.log('SUBSISTENTIA_ACQUISITION '+JSON.stringify({grams:r.grams,workUJ:r.workUJ,revision:r.revision,replay:true}));
});
