import test from 'node:test';import assert from 'node:assert/strict';
import {ZetaClient,createSessionProtocol} from '../../../ZETA/src/sdk.js';
import {RepresentationFeed} from '../../src/representation-feed.mjs';
test('native SDK representation feed with VITA and FAUNA, delta and replay',async()=>{
 const protocol=createSessionProtocol(),client=new ZetaClient(async message=>protocol(message),{prefix:'representation'});
 const config={biology:'vita-v1',fauna:'fauna-v1',seed:27,width:3,height:3,initialPopulation:24,maxPopulation:80,maxTicks:2048};
 await client.call('init',{worldId:'interop',config});const feed=new RepresentationFeed(client);
 const before=await feed.observe();assert.equal(before.delta.created.length,45);assert.equal((await feed.observe()).delta.updated.length,0);
 await client.call('step',{n:1});const next=await feed.observe();assert.ok(next.delta.updated.length>0);const saved=await client.call('exportSave');
 await client.call('step',{n:1});await client.call('replaySave',{save:saved});await feed.reset();const replay=await feed.observe();assert.deepEqual(replay.view,next.view);assert.equal(replay.delta.created.length,next.view.organisms.length);
});
