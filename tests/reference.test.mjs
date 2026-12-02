import test from 'node:test';import assert from 'node:assert/strict';import {resolveReference} from '../src/reference-resolution.mjs';
const ref={provider:'p',kind:'object',key:'1',generation:2};
test('resolve without leaking provider private metadata',async()=>{const p=new Map([['p',r=>({...r,secret:1})]]);assert.deepEqual(await resolveReference(ref,p),{status:'resolved',reference:ref});});
test('refuse missing and stale references',async()=>{assert.equal((await resolveReference(ref,new Map())).reason,'unknown-provider');assert.equal((await resolveReference(ref,new Map([['p',()=>null]]))).reason,'absent');assert.equal((await resolveReference(ref,new Map([['p',r=>({...r,generation:3})]]))).reason,'stale-generation');});
test('reject mismatched provider response',async()=>{await assert.rejects(resolveReference(ref,new Map([['p',r=>({...r,key:'2'})]])));});
