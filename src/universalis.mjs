// UNIVERSALIS host SDK. Providers retain native authority.
import {ProviderRegistry} from './contractus-registry.mjs';
import {canonicalIntent} from './intent-ledger.mjs';
import {DurableIntentLedger} from './transactio.mjs';
import {CheckpointCoordinator,restoreBundle} from './persistentia.mjs';
const check=b=>{if(!b)throw Error('UNIVERSALIS incompatible composition');};
const id=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,95}$/.test(x);
const version=x=>typeof x==='string'&&/^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$/.test(x);
const copy=structuredClone;
function compose(providers){
 check(Array.isArray(providers)&&providers.length>0&&providers.length<=64);
 const registry=new ProviderRegistry(),resolvers=new Map(),executors=new Map(),recovery=new Map(),manifest=[];
 for(const p of providers){
  check(id(p?.id)&&version(p.version)&&!resolvers.has(p.id)&&Array.isArray(p.offers)&&typeof p.resolve==='function');
  if(p.offers.length){check(typeof p.execute==='function');registry.register(p.id,p.offers);executors.set(p.id,p.execute.bind(p));}
  resolvers.set(p.id,p.resolve.bind(p));
  if(p.reconcile!==undefined){check(typeof p.reconcile==='function');recovery.set(p.id,p.reconcile.bind(p));}
  manifest.push({id:p.id,version:p.version,offers:copy(p.offers)});
 }
 return {registry,resolvers,executors,recovery,manifest};
}
export class UniversalRuntime{
 #composition;#ledger;#gate;#options;
 constructor(composition,ledger,{scope,readBarrier,checkpointPorts}){
  this.#composition=composition;this.#ledger=ledger;
  check(Array.isArray(checkpointPorts)&&checkpointPorts.every(p=>p?.id!=='universal-journal'));
  const manifest=composition.manifest;
  this.#options={scope,readBarrier,ports:[...checkpointPorts,{id:'universal-journal',version:'1.0.0',capture:async()=>({manifest:copy(manifest),journal:await ledger.checkpoint()}),validate:s=>!!s&&JSON.stringify(s.manifest)===JSON.stringify(manifest)&&s.journal?.version===1&&Array.isArray(s.journal.entries),restore:s=>copy(s.journal)}]};
  this.#gate=new CheckpointCoordinator(this.#options);
 }
 static async open({providers,journalStore,scope,readBarrier,checkpointPorts=[]}){
  const c=compose(providers),ledger=await DurableIntentLedger.open(journalStore,c);
  return new UniversalRuntime(c,ledger,{scope,readBarrier,checkpointPorts});
 }
 manifest(){return copy({sdkVersion:1,providers:this.#composition.manifest});}
 negotiate(request){return copy(this.#composition.registry.negotiate(request));}
 submit(raw){const i=canonicalIntent(raw);return this.#gate.run(()=>this.#ledger.submit(i));}
 // Trusted prepared callbacks run inside the same host gate as the durable transaction.
 submitPrepared(prepare,accept){check(typeof prepare==='function'&&typeof accept==='function');return this.#gate.run(async()=>{const prepared=await prepare();if(prepared===null)return {status:'not-dispatched'};const i=canonicalIntent(prepared),r=await this.#ledger.submit(i);await accept(copy(r),copy(i));return r;});}
 recoverPrepared(prepare,accept,onAbsent=()=>{}){check(typeof prepare==='function'&&typeof accept==='function'&&typeof onAbsent==='function');return this.#gate.run(async()=>{
  const transactionId=await prepare();check(id(transactionId));const entry=await this.#ledger.inspect(transactionId);
  if(!entry){await onAbsent(transactionId);return {status:'not-dispatched'};}
  const r=entry.state==='terminal'&&entry.result.status!=='uncertain'?entry.result:await this.#ledger.reconcile(transactionId,this.#composition.recovery.get(entry.intent.target.provider)??(()=>null));
  await accept(copy(r),copy(entry.intent));return r;
 });}
 reconcile(transactionId){check(id(transactionId));return this.#gate.run(async()=>{
  const entry=await this.#ledger.inspect(transactionId);check(entry);
  return this.#ledger.reconcile(transactionId,this.#composition.recovery.get(entry.intent.target.provider)??(()=>null));
 });}
 advance(operation){return this.#gate.run(operation);}
 capture(){return this.#gate.capture();}
 save(store){return this.#gate.save(store);}
 stageArchive(bundle,validateRestored){return restoreBundle(bundle,{...this.#options,validateRestored});}
}
export async function submitHypothesis(runtime,proposal,{stepIndex=0,bind}={}){
 check(typeof runtime?.submit==='function'&&proposal?.status==='hypothesis-only'&&Array.isArray(proposal.steps)&&Number.isSafeInteger(stepIndex)&&stepIndex>=0&&stepIndex<proposal.steps.length&&typeof bind==='function');
 return runtime.submit(canonicalIntent(await bind(copy(proposal.steps[stepIndex]))));
}
