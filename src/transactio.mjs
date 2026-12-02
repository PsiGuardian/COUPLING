import {IntentLedger,canonicalIntent} from './intent-ledger.mjs';
import {validateResult} from './contractus-registry.mjs';
const check=b=>{if(!b)throw Error('TRANSACTIO invalid journal');};
const copy=structuredClone;
const token=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,95}$/.test(x);
function resultOK(i,r){
 check(r&&r.intentId===i.id&&['confirmed','refused','uncertain'].includes(r.status));
 if(r.status==='confirmed')validateResult(i,{status:'accepted',descriptor:{...i.capability,provider:i.target.provider}},r);
 else check(token(r.reason));
 return copy(r);
}
// Store: one active ledger, atomic durable commit before resolution.
export class DurableIntentLedger{
 #store;#ledger;#rows=new Map();#receipts=new Set();#queue=Promise.resolve();#broken=false;#limit;
 constructor(store,dependencies,snapshot,{limit=10000}={}){
  check(typeof store?.commit==='function'&&Number.isSafeInteger(limit)&&limit>0&&snapshot?.version===1&&Array.isArray(snapshot.entries)&&snapshot.entries.length<=limit);
  this.#store=store;this.#ledger=new IntentLedger({...dependencies,limit});this.#limit=limit;
  for(const entry of snapshot.entries){
   const intent=canonicalIntent(entry.intent);check(!this.#rows.has(intent.id)&&['pending','terminal'].includes(entry.state));
   if(entry.state==='pending')check(entry.result===null);
   const result=entry.state==='terminal'?resultOK(intent,entry.result):null;
   if(result?.status==='confirmed'){const key=JSON.stringify([result.provider,result.receiptId]);check(!this.#receipts.has(key));this.#receipts.add(key);}
   this.#rows.set(intent.id,{intent,state:entry.state,result});
  }
 }
 static async open(store,dependencies,options){check(typeof store?.load==='function');return new DurableIntentLedger(store,dependencies,await store.load(),options);}
 #serial(fn){const p=this.#queue.then(fn);this.#queue=p.catch(()=>{});return p;}
 async #commit(rows){try{await this.#store.commit(copy({version:1,entries:[...rows.values()]}));}catch(e){this.#broken=true;throw e;}this.#rows=rows;}
 submit(raw){const intent=canonicalIntent(raw);return this.#serial(async()=>{
  check(!this.#broken);const prior=this.#rows.get(intent.id);
  if(prior){check(JSON.stringify(prior.intent)===JSON.stringify(intent));return prior.state==='terminal'?copy(prior.result):{intentId:intent.id,status:'uncertain',reason:'recovery-required'};}
  check(this.#rows.size<this.#limit);
  const admitted=new Map(this.#rows);admitted.set(intent.id,{intent,state:'pending',result:null});
  await this.#commit(admitted);
  let result;
  try{result=resultOK(intent,await this.#ledger.submit(intent));}catch{result={intentId:intent.id,status:'uncertain',reason:'provider-or-validation-error'};}
  let receipt=null;
  if(result.status==='confirmed'){receipt=JSON.stringify([result.provider,result.receiptId]);if(this.#receipts.has(receipt)){result={intentId:intent.id,status:'uncertain',reason:'duplicate-receipt'};receipt=null;}}
  const terminal=new Map(this.#rows);terminal.set(intent.id,{intent,state:'terminal',result});
  await this.#commit(terminal);if(receipt!==null)this.#receipts.add(receipt);
  return copy(result);
 });}
 // Recovery is read-only at the provider boundary. No executor call and no inference from absence.
 reconcile(id,lookup){return this.#serial(async()=>{
  check(!this.#broken&&typeof lookup==='function');const row=this.#rows.get(id);check(row);
  if(row.state==='terminal'&&row.result.status!=='uncertain')return copy(row.result);
  const witness=await lookup(copy(row.intent));
  if(witness===null)return {intentId:id,status:'uncertain',reason:'recovery-required'};
  const result=resultOK(row.intent,witness);check(result.status==='confirmed');
  const key=JSON.stringify([result.provider,result.receiptId]);check(!this.#receipts.has(key));
  const terminal=new Map(this.#rows);terminal.set(id,{intent:row.intent,state:'terminal',result});
  await this.#commit(terminal);this.#receipts.add(key);return copy(result);
 });}
 checkpoint(){return this.#serial(()=>{check(!this.#broken);return copy({version:1,entries:[...this.#rows.values()]});});}
 inspect(id){return this.#serial(()=>{check(!this.#broken);return copy(this.#rows.get(id)??null);});}
}
