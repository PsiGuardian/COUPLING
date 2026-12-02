import test from 'node:test';import assert from 'node:assert/strict';
import {structuralTransition,structuralLossEvent} from '../adapters/zeta/structural-observation.mjs';
const a={id:'ab',a:'a',b:'b',broken:false,restLengthM:1,currentLengthM:1};
const obs=(revision,links)=>({domain:'physical-world',revision,links});
const committed=(revision,links,kind='advance')=>({status:'committed',observation:obs(revision,links),receipt:{revision,kind,result:{fractureLossJ:.2}}});
test('native observations distinguish creation, extension and loss; no inferred per-link force',()=>{
 const r=structuralTransition(obs(1,[a]),committed(2,[{...a,currentLengthM:1.1,broken:true},{...a,id:'bc',a:'b',b:'c'}]));
 assert.equal(r.rows[0].status,'lost');assert.ok(Math.abs(r.rows[0].extensionM-.1)<1e-10);assert.equal(r.rows[1].status,'created');assert.equal(r.nativeFractureLossJ,.2);
 assert.throws(()=>structuralTransition(obs(1,[a]),committed(3,[a])));assert.throws(()=>structuralTransition(obs(1,[a]),committed(2,[{...a,b:'x'}])));assert.throws(()=>structuralTransition(obs(1,[a]),committed(2,[])));
 const offer={id:'intentio:1:1:2',tick:1,requester:'w:human:1',recipient:'w:human:2',first:{operation:'bond',unit:'link',amount:1,from:'a',to:'b'},second:{operation:'bond',unit:'link',amount:1,from:'b',to:'c'}};
 const p={offer,linkId:'ab',observer:offer.recipient,tick:4,admitted:true};const e=structuralLossEvent(r,p);
 assert.equal(e.kind,'structural-link-lost');assert.equal(e.subject,'ab');assert.throws(()=>structuralLossEvent(r,{...p,admitted:false}));assert.equal(structuralLossEvent(r,{...p,linkId:'bc'}),null);
});
