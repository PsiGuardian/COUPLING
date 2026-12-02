import test from 'node:test';import assert from 'node:assert/strict';import {captureMotus,prepareMotusTick,validateMotusBundle} from '../adapters/zeta/motus-bundle.mjs';
import {CoupledPhysicalObservationWorld} from '../src/physical-observation.mjs';
const id='w:human:1',bindings=[{organismId:id,actorId:'a',bodyId:'b'}],copy=structuredClone;
function zeta(tick=0,revision=-1){
 const representation=()=>({schema:1,worldId:'w',tick,organisms:[{id,kind:'human'}]});
 return {representation,locomotion:()=>({version:1,worldId:tick?'w':null,scope:tick?'s':null,tick:tick-1,revision,intents:[]}),checkpoint:()=>({tick,revision}),stepWithExternalLocomotion(batch){assert.equal(batch.tick,tick);revision=batch.revision;tick++;},biologicalEvents:afterTick=>({afterTick,tick,events:[]}),biologicalChanges:()=>null};
}
function bio(view){return {get cursor(){return view.tick;},checkpoint:()=>({previousRepresentation:copy(view)}),apply({view:v}){view=copy(v);return {tick:v.tick};}};}
const observation=s=>({domain:'physical-world',schemaVersion:5,sourceVersion:5,revision:s.revision,physicalTimeS:s.time,actors:[{id:'a',mechanicalBodyId:'b',workRemainingUJ:100}],bodies:[{id:'b',fixed:false,positionM:[s.x,1,0]}]});
const projection=s=>({scope:'s',revision:s.revision});
const bridge={version:1,observationVersion:5,observeWorld:(_,s)=>({observation:observation(s),projection:projection(s)}),prepareWorld:(_,s,c)=>{const n={...s,revision:s.revision+1,time:s.time+.01,x:s.x+.01};return {expectedRevision:s.revision,state:n,observation:observation(n),transition:{status:'committed',projection:projection(n),receipt:{id:c.id,kind:c.kind,revision:n.revision,result:{}}}};}};
const physicalPort={checkpoint:copy,restore:copy},deps={bridge,physicalPort,restoreZeta:s=>zeta(s.tick,s.revision),biologicalProjection:{restore:s=>bio(s.previousRepresentation)}};
test('isolated prepare consumes one revision; failed prepare leaves caller checkpoint unchanged; replay exact',()=>{
 const z=zeta(),world=new CoupledPhysicalObservationWorld(bridge,{scope:'s',state:{version:5,revision:0,time:0,x:0}}),initial=captureMotus({zeta:z,world,biological:bio(z.representation()),physicalPort,scope:'s',offsetM:[0,0,0],bindings});
 assert.equal(validateMotusBundle(initial,deps),true);const boot=prepareMotusTick(initial,deps);assert.equal(boot.checkpoint.tick,1);assert.equal(boot.checkpoint.revision,0);
 const cp=boot.checkpoint,save=copy(cp);assert.throws(()=>prepareMotusTick(cp,deps,{id:'bad',kind:'advance',expectedRevision:9}));assert.deepEqual(cp,save);
 const cmd={id:'go',kind:'advance',expectedRevision:0},a=prepareMotusTick(cp,deps,cmd),b=prepareMotusTick(copy(cp),deps,cmd);assert.deepEqual(a,b);assert.equal(a.checkpoint.tick,2);assert.equal(a.checkpoint.revision,1);assert.equal(a.mechanical[0].displacementM,.01);assert.deepEqual(cp,save);
 assert.equal(validateMotusBundle(a.checkpoint,deps),true);const bad=copy(a.checkpoint);bad.projection.revision=0;assert.throws(()=>validateMotusBundle(bad,deps));
});
