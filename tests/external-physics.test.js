import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,existsSync} from 'node:fs';
import {matterPort} from '../adapters/hydros/matter-port.js';import {ZetaEngine} from '../../ZETA/src/index.js';import {ZetaSession} from '../../ZETA/src/sdk.js';
const legacy=JSON.parse(readFileSync(new URL('./fixtures/w10-zeta-legacy.json',import.meta.url)));
const deps={physicsPort:matterPort};
const upgrade=s=>({...s,version:'1.7.2'});
test('no embedded physics; explicit real provider, isolated sessions',()=>{assert.equal(existsSync(new URL('../../ZETA/src/hydros',import.meta.url)),false);const a=new ZetaEngine({initialPopulation:8},deps),b=new ZetaEngine({initialPopulation:8},deps);a.enableMatter();b.enableMatter();const before=b.snapshot();a.step(24);assert.deepEqual(b.snapshot(),before);assert.ok(a.matterReport().totals.completed>0);assert.throws(()=>ZetaEngine.restore(a.snapshot(),{physicsPort:null}),/external physics port required/);});
for(const f of legacy.fixtures)test('W10 exact checkpoint and continuation '+f.policy,()=>{const r=ZetaEngine.restore(f.checkpoint,deps);assert.deepEqual(r.snapshot(),upgrade(f.checkpoint));r.step(12);assert.deepEqual(r.snapshot(),upgrade(f.continued));assert.ok(r.assertInvariants());});
test('W10 SDK journal replays exactly with injected external physics',()=>{const s=ZetaSession.replay(legacy.session,deps).exportSave();assert.deepEqual(s.checkpoint.engine,upgrade(legacy.session.checkpoint.engine));assert.deepEqual(s.journal,legacy.session.journal);assert.throws(()=>ZetaSession.replay(legacy.session,{physicsPort:null}),/external physics port required/);});
test('bad provider contract fails before simulation',()=>{assert.throws(()=>new ZetaEngine({}, {physicsPort:{version:2}}),/compatible external/);});
