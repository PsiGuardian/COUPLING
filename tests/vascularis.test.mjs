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

test('REGENERATIO observation requires the native port',()=>{
 const {s,h}=fixture();assert.throws(()=>connectVascularis(h).observeRepair(s,'n'),/native REGENERATIO/);
});
test('REGENERATIO bridge delegates repair and rejects inconsistent native witness',()=>{
 const s={version:5,revision:0,mechanics:{timeS:0},damage:100,local:1000,spent:0,material:0,total:5000};
 const regional=(s,networkId)=>({version:1,networkId,actorId:'agent',physicalTimeS:0,regions:[{bodyId:'a',remainingUJ:s.local},{bodyId:'b',remainingUJ:0}],regionalRemainingUJ:s.local,actorRemainingUJ:s.total,actorUnallocatedUJ:s.total-s.local});
 const regen=(s,networkId)=>({version:1,networkId,actorId:'agent',physicalTimeS:0,regions:[{bodyId:'a',damage:s.damage,remainingWorkUJ:s.local,repairConstituentIndex:0,repairMaterialG:s.material,repairSpentUJ:s.spent},{bodyId:'b',damage:0,remainingWorkUJ:0,repairConstituentIndex:0,repairMaterialG:0,repairSpentUJ:0}]});
 const h={perfusioPort:{version:1,observe:regional},regeneratioPort:{version:1,observe:regen},vascularisPort:{version:1,plan(){},observe(s,networkId){return {version:1,networkId,physicalTimeS:0,perfusion:regional(s,networkId)}}},cinematicaPhysicalWorldPort:{step(s,c){const before=s.damage;s.damage-=100;s.local-=200;s.total-=300;s.material+=10;s.spent+=200;s.revision++;return {retry:false,state:s,receipt:{id:c.id,kind:c.kind,result:{actorId:'agent',networkId:c.networkId,bodyId:'a',repairMaterialG:10,repairWorkUJ:200,handlingWorkUJ:100,damageBefore:before,damageAfter:s.damage,pointsRestored:100,transfer:{from:'b',to:'a',grams:10,phase:'solid'}}}}}}};
 const api=connectVascularis(h),before=structuredClone(s),input={state:s,networkId:'n',actorId:'agent',from:'b',to:'a',constituent:0,grams:10,proposal:{sourceShape:{kind:'box'},targetShape:{kind:'box'}},expectedRevision:0,transactionId:'r'};
 const a=api.prepareRepair(input);assert.equal(a.status,'prepared-not-published');assert.equal(a.observation.regions[0].damage,0);assert.deepEqual(s,before);
 const native=h.cinematicaPhysicalWorldPort.step;h.cinematicaPhysicalWorldPort.step=(s,c)=>{const a=native(s,c);a.receipt.result.repairWorkUJ++;return a;};
 assert.throws(()=>api.prepareRepair(input),/native integrity/);assert.deepEqual(s,before);
});

test('AETERNITAS bridge requires the native observation port',()=>{
 const {s,h}=fixture();assert.throws(()=>connectVascularis(h).observeIntegrity(s,'n'),/native AETERNITAS/);
});
