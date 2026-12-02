import test from 'node:test';import assert from 'node:assert/strict';import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';
import {RepresentationFeed} from '../../src/representation-feed.mjs';
test('native REPRESENTATION v1 SDK, geometry, pregnancy and replay',async()=>{
 const load=(root,file)=>import(pathToFileURL(resolve(root,file)).href);
 const {ZetaClient,createSessionProtocol}=await load(process.env.ZETA_REPRESENTATION_ROOT,'src/sdk.js'),{RepresentationPopulation}=await load(process.env.MORPHOS_REPRESENTATION_ROOT,'src/index.js');
 const protocol=createSessionProtocol(),client=new ZetaClient(async message=>protocol(message),{prefix:'representation-cross'});
 await client.call('init',{worldId:'interop',config:{biology:'vita-v1',fauna:'fauna-v1',seed:27,width:3,height:3,initialPopulation:24,maxPopulation:80,maxTicks:2048}});
 const pop=new RepresentationPopulation({worldId:'interop',visualAlgorithm:2,lod:'far'}),feed=new RepresentationFeed(client,{projection:pop});
 const initial=await feed.observe();assert.equal(initial.geometry.upsert.length,45);assert.ok(pop.get('interop:human:1'));assert.ok(pop.get('interop:animal:1'));assert.equal((await feed.observe()).geometry.upsert.length,0);
 let human=false,animal=false,packet=initial;
 for(let i=0;i<200;i++){
  for(const r of packet.view.organisms){
   const p=pop.get(r.id);assert.ok(p);assert.equal(p.native.growth,r.growth);assert.equal(p.poseStatus,'neutral-visual-reference-not-execution');
   if(r.kind==='human'){assert.equal(p.geometry.profile.identity.native.growth,r.growth);if(r.gestation?.active&&r.gestation.progress>0){assert.equal(p.geometry.profile.physiognomia.gestationProgress,r.gestation.progress);assert.ok(p.geometry.profile.parts.some(q=>q.id==='physiognomia-gestation'));human=true;}}
   else{assert.equal(p.geometry.nativeGrowth,r.growth);assert.ok(p.geometry.asset.sha256);if(r.gestation?.active&&r.gestation.progress>0){assert.equal(p.gestationProgress,r.gestation.progress);animal=true;}}
  }
  if(human&&animal)break;await client.call('step',{n:1});packet=await feed.observe();
 }
 assert.ok(human&&animal,'native pregnancies not reached');const saved=await client.call('exportSave'),savedView=packet.view,savedGeometry=savedView.organisms.map(r=>pop.get(r.id));
 await client.call('step',{n:1});await feed.observe();await client.call('replaySave',{save:saved});await feed.reset();const replay=await feed.observe();assert.deepEqual(replay.view,savedView);assert.deepEqual(replay.geometry.upsert,savedGeometry);assert.equal(replay.delta.fromTick,null);
});
