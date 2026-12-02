import test from 'node:test';
import assert from 'node:assert/strict';
import {connectVascularis} from '../adapters/hydros/vascularis.mjs';
function fixture(flow=true){
 const s={version:5,revision:7,mechanics:{timeS:.125},samples:0,grams:0};
 const q={edgeId:'ab',from:'a',to:'b',grams:3},observe=(s,id)=>({version:1,networkId:id,actorId:'agent',constituentIndex:0,physicalTimeS:s.mechanics.timeS,ledger:{samples:s.samples,transportedG:s.grams}});
 const plan=(s,id)=>({version:1,networkId:id,actorId:'agent',physicalTimeS:s.mechanics.timeS,constituent:0,elapsedS:.125,candidates:[q],selected:flow?q:null});
 const h={vascularisPort:{version:1,observe,plan},cinematicaPhysicalWorldPort:{step(s,c){assert.equal(c.expectedRevision,s.revision);const r=plan(s,c.networkId);s.samples++;s.grams+=r.selected?.grams??0;s.revision++;return {state:s,retry:false,receipt:{id:c.id,kind:c.kind,result:{...r,transfer:r.selected}}};}}};
 return {s,h};
}
test('vascular adapter delegates plan and prepares without mutating authority',()=>{
 const {s,h}=fixture(),api=connectVascularis(h),snap=structuredClone(s),proposal={sourceShape:{kind:'box'},targetShape:{kind:'box'}};
 assert.equal(api.plan(s,'n').native.selected.grams,3);
 const input={state:s,networkId:'n',expectedRevision:7,transactionId:'sample',proposal},a=api.prepare(input);
 assert.equal(a.status,'prepared-not-published');assert.equal(a.receipt.result.transfer.grams,3);assert.equal(a.state.revision,8);assert.deepEqual(s,snap);assert.equal(a.command.grams,undefined);
 assert.throws(()=>api.prepare({...input,expectedRevision:6}),/revision/);assert.throws(()=>api.prepare({...input,proposal:{...proposal,grams:4}}),/geometry/);
 h.cinematicaPhysicalWorldPort.step=()=>{throw Error('native budget');};assert.throws(()=>api.prepare(input),/native budget/);assert.deepEqual(s,snap);
});
test('vascular no-flow sample rejects geometry and preserves native null transfer',()=>{
 const {s,h}=fixture(false),api=connectVascularis(h),input={state:s,networkId:'n',expectedRevision:7,transactionId:'idle'};
 assert.throws(()=>api.prepare({...input,proposal:{sourceShape:{},targetShape:{}}}),/no-flow/);
 assert.equal(api.prepare(input).receipt.result.transfer,null);
});

test('PERFUSIO allocation bridge refuses provider without native regional observation',()=>{
 const {s,h}=fixture();const api=connectVascularis(h);
 assert.throws(()=>api.observeRegional(s,'n'),/native PERFUSIO/);
});
