import {persistentRef,normalizeIntent} from '../../src/contractus-registry.mjs';
const check=b=>{if(!b)throw new RangeError('CONTRACTUS inspection provider');};
const same=(a,b)=>a.provider===b.provider&&a.kind===b.kind&&a.key===b.key&&a.generation===b.generation;
// Trusted synchronous read-only adapter. Native lookup and inspect own all geometry and physical semantics.
export function inspectionProvider({provider,capability,lookup,inspect,currentTick}){
 check(typeof lookup==='function'&&typeof inspect==='function'&&typeof currentTick==='function');
 const normalize=r=>persistentRef(r?.provider,r?.kind,r?.key,r?.generation);
 const offer=normalizeIntent({id:'inspection',tick:0,actor:persistentRef(provider,'actor','probe'),target:persistentRef(provider,'target','probe'),capability}).capability;
 const find=r=>{const row=lookup(r);if(row===null)return null;const reference=normalize(row.reference);check(reference.provider===provider&&reference.kind===r.kind&&reference.key===r.key);return {reference,value:row.value};};
 return {
  offer:{...offer},
  resolve(r){check(r.provider===provider);return find(r)?.reference??null;},
  execute(raw){
   const i=normalizeIntent(raw),tick=currentTick();check(Number.isSafeInteger(tick)&&tick>=i.tick&&i.target.provider===provider&&JSON.stringify(i.capability)===JSON.stringify(offer));
   const refusal=reason=>({intentId:i.id,provider,tick,status:'refused',reason});
   if(tick!==i.tick)return refusal('stale-tick');
   const row=find(i.target);if(row===null)return refusal('absent');if(!same(row.reference,i.target))return refusal('stale-generation');
   const data=inspect(row.value,raw.parameters,{actor:i.actor,tick});check(currentTick()===tick);
   return {intentId:i.id,provider,tick,status:'confirmed',receiptId:i.id,data};
  }
 };
}
