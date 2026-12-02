import {canonicalIntent} from '../../src/intent-ledger.mjs';
// Explicit adapter to HYDROS native material transfers; no local material or object state.
import {persistentRef,normalizeIntent} from '../../src/contractus-registry.mjs';
const check=b=>{if(!b)throw Error('TRANSACTIO material adapter');};
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const kinds=new Set(['transfer','excavate','mix','deposit','separate','transfer-mixture']);
export function materialProvider({provider,world,currentTick,actorBinding}){
 check(typeof world?.nativeState==='function'&&typeof world.step==='function'&&typeof currentTick==='function'&&typeof actorBinding==='function');
 persistentRef(provider,'slot','probe');
 const offer={capability:'material.transfer',contractVersion:'1.0.0',unit:'g',frame:'world'};
 const exists=(state,key)=>state.matter.slots.some(s=>s.id===key);
 return {
  offer,
  resolve(r){check(r.provider===provider&&r.kind==='slot');return exists(world.nativeState(),r.key)?persistentRef(provider,'slot',r.key):null;},
  reconcile(raw){
   const i=canonicalIntent(raw),tick=currentTick(),p=i.parameters,op=p?.operation;
   check(nat(tick)&&tick>=i.tick&&i.target.provider===provider&&i.target.kind==='slot'&&i.target.generation===0&&JSON.stringify(i.capability)===JSON.stringify(offer)&&p&&nat(p.expectedRevision)&&op&&kinds.has(op.kind)&&op.from===i.target.key);
   const actor=actorBinding(i.actor);check(typeof actor==='string'&&op.actor===actor);
   const state=world.nativeState(),entry=state.journal.find(e=>e.id===i.id);
   if(!entry)return null;
   const command={id:i.id,kind:'matter',expectedRevision:p.expectedRevision,operation:op};
   check(entry.command===JSON.stringify(command)&&entry.receipt?.id===i.id&&entry.receipt.kind==='matter'&&entry.receipt.revision===p.expectedRevision+1);
   return {intentId:i.id,provider,tick,status:'confirmed',receiptId:i.id,data:{nativeReceipt:entry.receipt}};
  },
  execute(raw){
   const i=normalizeIntent(raw),tick=currentTick();check(nat(tick)&&tick>=i.tick&&i.target.provider===provider&&i.target.kind==='slot'&&JSON.stringify(i.capability)===JSON.stringify(offer));
   const refused=reason=>({intentId:i.id,provider,tick,status:'refused',reason});
   if(tick!==i.tick)return refused('stale-tick');
   const state=world.nativeState(),p=raw.parameters,op=p?.operation;
   check(p&&nat(p.expectedRevision)&&op&&kinds.has(op.kind)&&op.from===i.target.key);
   if(i.target.generation!==0||!exists(state,i.target.key)||!exists(state,op.to))return refused('stale-reference');
   const actor=actorBinding(i.actor);
   if(typeof actor!=='string'||!state.matter.actors.some(a=>a.id===actor)||op.actor!==actor)return refused('actor-binding');
   if(p.expectedRevision!==state.revision)return refused('revision-conflict');
   // The existing coupled world commits only a validated native transition.
   // Exceptions are left uncertain at the journal boundary; no fabricated receipt.
   const r=world.step({id:i.id,kind:'matter',expectedRevision:p.expectedRevision,operation:structuredClone(op)});
   check(r.receipt?.id===i.id&&r.receipt.kind==='matter'&&r.receipt.revision===state.revision+1&&r.status==='committed');
   return {intentId:i.id,provider,tick,status:'confirmed',receiptId:i.id,data:{nativeReceipt:r.receipt}};
  }
 };
}
