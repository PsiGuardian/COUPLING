// Process-local at-most-once dispatch. An uncertain outcome is never retried automatically.
import {normalizeIntent,validateResult} from './contractus-registry.mjs';
import {resolveReference} from './reference-resolution.mjs';
const check=b=>{if(!b)throw new RangeError('CONTRACTUS ledger');};
// Canonical bounded JSON parameters; provider validates their domain-specific schema.
function parameters(x,depth=0,budget={left:4096}){
 check(depth<=8&&--budget.left>=0);
 if(x===null||typeof x==='boolean'||typeof x==='number'&&Number.isFinite(x)||typeof x==='string'&&x.length<=4096)return x;
 if(Array.isArray(x)){check(x.length<=256);return Array.from(x,v=>parameters(v,depth+1,budget));}
 check(x&&Object.getPrototypeOf(x)===Object.prototype);const keys=Object.keys(x).sort();check(keys.length<=128&&keys.every(k=>k.length<=128));
 return Object.fromEntries(keys.map(k=>[k,parameters(x[k],depth+1,budget)]));
}
export function canonicalIntent(raw){
 check(raw&&Object.keys(raw).every(k=>['id','tick','actor','target','capability','parameters'].includes(k)));
 return {...normalizeIntent(raw),parameters:parameters(raw.parameters===undefined?null:raw.parameters)};
}
export class IntentLedger {
 #registry; #resolvers; #executors; #entries=new Map(); #receipts=new Set(); #limit;
 constructor({registry,resolvers,executors,limit=10000}){check(typeof registry?.negotiate==='function'&&resolvers instanceof Map&&executors instanceof Map&&Number.isSafeInteger(limit)&&limit>0);this.#registry=registry;this.#resolvers=resolvers;this.#executors=executors;this.#limit=limit;}
 async submit(raw){
  const intent=canonicalIntent(raw),key=JSON.stringify(intent),old=this.#entries.get(intent.id);
  if(old){check(old.key===key);return structuredClone(await old.promise);}
  check(this.#entries.size<this.#limit);
  // Defer all provider calls until the entry is installed, including synchronous reentrancy.
  const promise=Promise.resolve().then(()=>this.#dispatch(intent)).catch(()=>({status:'uncertain',reason:'provider-or-validation-error',intentId:intent.id}));
  this.#entries.set(intent.id,{key,promise});return structuredClone(await promise);
 }
 async #dispatch(intent){
  const refused=reason=>({status:'refused',reason,intentId:intent.id});
  const selection=this.#registry.negotiate(intent.capability);if(selection.status!=='accepted')return refused(selection.reason);
  const provider=selection.descriptor.provider;if(intent.target.provider!==provider)return refused('target-provider-mismatch');
  for(const reference of [intent.actor,intent.target]){const r=await resolveReference(reference,this.#resolvers);if(r.status!=='resolved')return refused(r.reason);}
  const execute=this.#executors.get(provider);if(typeof execute!=='function')return refused('executor-unavailable');
  const response=await execute(structuredClone(intent));
  const result=validateResult(intent,selection,response);
  if(result.status==='confirmed'){const receipt=JSON.stringify([provider,result.receiptId]);if(this.#receipts.has(receipt))return {status:'uncertain',reason:'duplicate-receipt',intentId:intent.id};this.#receipts.add(receipt);if(Object.hasOwn(response,'data'))result.data=parameters(response.data);}
  return result;
 }
}
