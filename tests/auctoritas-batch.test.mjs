import test from 'node:test';import assert from 'node:assert/strict';import {sharedLocomotionBatch} from '../adapters/zeta/auctoritas-batch.mjs';
const a='w:human:1',v={schema:1,worldId:'w',tick:1,organisms:[{id:a,kind:'human'}]},o={version:1,revision:2,stamp:{barrier:1,revision:2},coordinateFrame:'native-cinematica-world',roster:[{id:'g',bodyIds:['b']}],bodies:[{id:'b',fixed:false,positionM:[1,2,3]}]},input={representation:v,observation:o,locomotion:{version:1,worldId:'w',scope:'s',tick:0,revision:1,intents:[{id:'intent',organismId:a}]},bindings:[{organismId:a,groupId:'g',bodyId:'b'}],scope:'s',offsetM:[2,0,-1],calibrated:true};
test('explicit shared root pose and unknown admission, no speculative command receipt',()=>{
 const r=sharedLocomotionBatch(input);assert.deepEqual(r.rows[0].position,{x:3,z:2});assert.equal(r.rows[0].command.status,'unobserved');
 assert.throws(()=>sharedLocomotionBatch({...input,calibrated:false}));assert.throws(()=>sharedLocomotionBatch({...input,observation:{...o,stamp:{barrier:0,revision:2}}}));assert.throws(()=>sharedLocomotionBatch({...input,bindings:[{...input.bindings[0],bodyId:'foreign'}]}));
});
