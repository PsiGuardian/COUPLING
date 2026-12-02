import test from 'node:test';import assert from 'node:assert/strict';
import {ZetaClient,createSessionProtocol} from '../../ZETA/src/sdk.js';
import {dependencies} from '../adapters/zeta/bootstrap.js';
import {CoupledObservation} from '../src/session.js';
import {PsycheSession} from '../src/psyche-session.js';
import {DominiumSession} from '../src/dominium-session.js';
import {DominiumInventory} from '../adapters/hydros/dominium-inventory.js';
import {checkCorpusStride} from '../adapters/hydros/corpus-movement.js';
import {createRepresentationBrowserHost} from '../adapters/zeta/representation-browser-host.js';
let sessionSequence=0;
function make(){const base=new CoupledObservation(new ZetaClient(createSessionProtocol(dependencies),{prefix:'browser-representation-'+(++sessionSequence)}));const dom=new DominiumSession(new PsycheSession(base),(v,s)=>new DominiumInventory(v,s),checkCorpusStride);return createRepresentationBrowserHost(dom,()=>base.representation());}
test('browser host native representation follows DOMINIUM and survives fresh restore',async()=>{const h=make(),a=await h.init({worldId:'integration-native',biology:'vita-v1',fauna:'fauna-v1'}),r=a.view.representation;assert.equal(r.tick,a.view.tick);assert.equal(r.delta.upsert.length,a.view.actors.length+a.view.fauna.animals.length);assert.equal(r.visual.animalVisualAlgorithm,2);const b=await h.step(1),save=await h.save(),repeat=await h.observe();assert.equal(b.view.representation.tick,b.view.tick);assert.equal(repeat.view.representation.delta.upsert.length,0);assert.deepEqual(await h.save(),save);const restored=await make().restore(save);assert.equal(restored.view.representation.delta.fromTick,null);assert.equal(restored.view.representation.tick,b.view.tick);const expected=new Map(r.delta.upsert.map(x=>[x.id,x]));for(const x of b.view.representation.delta.remove)expected.delete(x);for(const x of b.view.representation.delta.upsert)expected.set(x.id,x);assert.deepEqual(restored.view.representation.delta.upsert.map(x=>x.geometryKey),restored.view.representation.delta.upsert.map(x=>expected.get(x.id).geometryKey));});
