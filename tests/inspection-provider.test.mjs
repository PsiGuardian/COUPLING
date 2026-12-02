import test from 'node:test';import assert from 'node:assert/strict';
import {inspectionProvider} from '../adapters/contractus/inspection-provider.mjs';
import {persistentRef,ProviderRegistry} from '../src/contractus-registry.mjs';import {IntentLedger} from '../src/intent-ledger.mjs';
const capability={capability:'inspect.length',contractVersion:'1.0.0',unit:'m',frame:'world'};
const target=persistentRef('p','object','2'),actor=persistentRef('z','human','1');
const intent={id:'i',tick:3,actor,target,capability};
test('inspection provider supplies authoritative read-only payload via ledger',async()=>{const p=inspectionProvider({provider:'p',capability,lookup:r=>({reference:r,value:{length:2}}),inspect:v=>({length:v.length}),currentTick:()=>3});const registry=new ProviderRegistry();registry.register('p',[p.offer]);const ledger=new IntentLedger({registry,resolvers:new Map([['z',r=>r],['p',p.resolve]]),executors:new Map([['p',p.execute]])});assert.deepEqual((await ledger.submit(intent)).data,{length:2});});
test('provider revalidates reference and tick before inspection',()=>{let calls=0,tick=3;const p=inspectionProvider({provider:'p',capability,lookup:r=>({reference:{...r,generation:1},value:{}}),inspect:()=>{calls++;return {}},currentTick:()=>tick});assert.equal(p.execute(intent).reason,'stale-generation');tick=4;assert.equal(p.execute(intent).reason,'stale-tick');assert.equal(calls,0);});
