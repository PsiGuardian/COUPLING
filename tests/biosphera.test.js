import test from 'node:test';import assert from 'node:assert/strict';
import {ZetaClient,createSessionProtocol} from '../../ZETA/src/sdk.js';import {CURRENT_WORLD_PROFILE as currentProfile,WORKSPACE_RELEASES,simulationVersion} from '../src/release.js';
const {circulatio:unusedCirculation,...CURRENT_WORLD_PROFILE}=currentProfile;
import {dependencies} from '../adapters/zeta/bootstrap.js';import {CoupledObservation} from '../src/session.js';
const {natura:unused,vitalis:unusedVitalis,...biosphere}=CURRENT_WORLD_PROFILE;
const make=prefix=>new CoupledObservation(new ZetaClient(createSessionProtocol(dependencies),{prefix}));
test('current BIOSPHERA profile across actual SDK, replay and physical receipt ledger',async()=>{const h=make('bios-a');let r=await h.init({worldId:'bios-test',seed:27,...biosphere});assert.equal(r.view.biology.metabolism.biosphere.version,1);r=await h.step(100);assert.ok(r.view.biology.metabolism.biosphere.cells.some(c=>c.species.mammoth.foodG>0));const save=await h.save();assert.equal(save.engineVersion,simulationVersion(biosphere));const restored=make('bios-b');assert.deepEqual((await restored.restore(save)).view,r.view);assert.deepEqual((await restored.step(8)).view,(await h.step(8)).view);});
test('coupling refuses an old SDK even if its API version is unchanged',async()=>{const h=new CoupledObservation({call:async cmd=>cmd==='capabilities'?{releaseVersion:'1.7.2',physicsRelease:WORKSPACE_RELEASES.HYDROS,apiVersion:1}:null});await assert.rejects(h.init(),/Release mismatch/);});
