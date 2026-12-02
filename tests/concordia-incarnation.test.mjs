import test from 'node:test';
import assert from 'node:assert/strict';
import {connectConcordia} from '../adapters/hydros/concordia.mjs';
function fixture(){
 const cp=structuredClone;
 const h={cinematicaPhysicalWorldPort:{version:5,restore:cp,checkpoint:cp},physicalObservationPortV5:{version:5,world:s=>({revision:s.revision})},observeMechanicalAnatomy:(s,id)=>({version:1,actorId:id,primaryBodyId:'body-'+id,bodies:[{id:'body-'+id}]})};
 const m={BiologicalEventProjection:{restore:b=>({checkpoint:()=>cp(b)})},RepresentationPopulation:class{apply({view}){this.rows=view.organisms;}get(id){return this.rows.find(r=>r.id===id);}},projectMechanicalAnatomy:({anatomy,representation,bindings})=>({...anatomy,organismId:representation?.id,regions:bindings})};
 const founder={type:'founder',organismId:'w:human:1',eventId:'f1',tick:0};
 const births=[{type:'birth',organismId:'w:human:3',eventId:'b3',tick:1},{type:'birth',organismId:'w:human:2',eventId:'b2',tick:1}];
 const bundle={version:1,tick:1,revision:0,bindings:[],physical:{version:5,revision:0},biological:{worldId:'w',events:[founder,...births],previousRepresentation:{tick:1,organisms:[founder,...births].map(e=>({id:e.organismId}))}}};
 const req={organismId:founder.organismId,actorId:'a',bodyId:'body-a',bindings:[{regionId:'trunk',attachmentId:'trunk',bodyId:'body-a'}],expectedRevision:0,expectedTick:1};
 return {api:connectConcordia(h,m),bundle,req};
}
test('founder metadata, duplicate, stale and birth rejection',()=>{
 const {api,bundle,req}=fixture(),before=structuredClone(bundle),initial=api.initial(bundle),next=api.adopt(initial,bundle,req);
 assert.deepEqual(bundle,before);assert.equal(initial.rows.length,0);assert.equal(next.rows.length,1);assert.equal(api.validate(structuredClone(next),bundle),true);
 assert.throws(()=>api.adopt(next,bundle,req),/already adopted/);
 assert.throws(()=>api.adopt(initial,bundle,{...req,expectedRevision:1}),/stale barrier/);
 assert.throws(()=>api.adopt(initial,bundle,{...req,organismId:'w:human:2'}),/living founder/);
});
test('pending birth order and existing bindings',()=>{
 const {api,bundle}=fixture(),reg=api.initial(bundle);
 assert.deepEqual(api.pending(reg,bundle).map(e=>e.organismId),['w:human:2','w:human:3']);
 bundle.bindings.push({organismId:'w:human:2',actorId:'other',bodyId:'body-other'});
 assert.deepEqual(api.pending(reg,bundle).map(e=>e.organismId),['w:human:3']);
});
test('conflicting ownership and incomplete physical coverage',()=>{
 const {api,bundle,req}=fixture(),reg=api.initial(bundle);
 assert.throws(()=>api.adopt(reg,bundle,{...req,bindings:[]}),/physical ownership/);
 bundle.bindings.push({organismId:'w:human:2',actorId:'a',bodyId:'body-a'});
 assert.throws(()=>api.adopt(reg,bundle,req),/MOTUS binding conflict/);
});
