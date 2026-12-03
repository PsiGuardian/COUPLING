// Trusted local export of replay-verified detached native PRAXIS campaigns.
import {nativeFabricationAuthorityDigest as hash} from './native-fabrication-transaction.mjs';
const cp=structuredClone,check=(b,m)=>{if(!b)throw RangeError('SYNERGIA: '+m);};
export class SynergiaExperiments{
 #h;#pin;#read;#local;#store;#busy=false;
 constructor({hydros,pin,readCampaign,observeLocally,store}){
  check(hydros?.physicalExperimentPort?.version===1&&/^[a-f0-9]{40}$/.test(pin)&&[readCampaign,observeLocally,store?.load,store?.commit].every(f=>typeof f==='function'),'providers');
  this.#h=hydros;this.#pin=pin;this.#read=readCampaign;this.#local=observeLocally;this.#store=store;
 }
 #validate(r){
  const e=r.evidence;check(e.pin===this.#pin&&hash(e)===r.provenance,'provenance');
  const v=this.#h.cinematicaPhysicalWorldPort,contexts=e.contexts.map(c=>({id:c.id,world:v.restore(cp(c.checkpoint))}));
  const report=this.#h.physicalExperimentPort.compare(contexts,cp(e.campaign));check(hash(report)===hash(e.report),'native replay');
  return {contract:'PRAXIS-local-campaign-v1',id:e.id,observer:e.observer,tick:e.tick,provenance:r.provenance,providerDigest:hash(e.pin),contextDigests:e.contexts.map(c=>hash(c.checkpoint)),programs:cp(e.campaign.candidates),report:cp(report)};
 }
 async observe(session,q,selection=null){
  check(!this.#busy,'reentrant');this.#busy=true;
  try{
   const v=session.publicView();if(q.tick!==v.tick||!v.individuals.some(a=>a.id===q.observer))return {id:q.id,status:'refused-admission'};
   const h=await this.#store.load();check(h?.version===1&&Array.isArray(h.records),'journal');for(const r of h.records)this.#validate(r);
   let r=h.records.find(r=>r.evidence.id===q.id);
   if(r&&r.evidence.observer!==q.observer)return {id:q.id,status:'refused-admission'};
   // Candidate requests must match the individual's current private selection.
   // Legacy host-attested observations remain available through observe().
   if(selection!==null){
    const p=selection.proposal;
    if(typeof session.experimentProposal!=='function'||!p||p.observer!==q.observer||p.tick!==q.tick||p.providerDigest!==hash(this.#pin)||p.status!=='detached-experiment-hypothesis'||p.executionAuthorized!==false)return {id:q.id,status:'refused-admission'};
    if(r){if(hash(r.evidence.campaign)!==hash(p.campaign)||r.evidence.contexts.length!==1||hash(r.evidence.contexts[0].checkpoint)!==p.contextDigest)return {id:q.id,status:'refused-admission'};}
    else{const current=session.experimentProposal(q.observer,cp(selection.options),cp(selection.policy));if(!current||hash(current)!==hash(p))return {id:q.id,status:'refused-admission'};}
   }
   if(await this.#local(cp(q))!==true)return {id:q.id,status:'not-observed'};
   if(!r){
    const src=await this.#read(cp(q));if(!src||src.tick!==q.tick)return {id:q.id,status:'refused-admission'};
    if(selection!==null){
     const p=selection.proposal;
     if(!Array.isArray(src.contexts)||src.contexts.length!==1||hash(src.contexts[0].checkpoint)!==p.contextDigest||hash(src.campaign)!==hash(p.campaign))return {id:q.id,status:'refused-admission'};
     const contexts=src.contexts.map(c=>({id:c.id,world:this.#h.cinematicaPhysicalWorldPort.restore(cp(c.checkpoint))}));
     try{src.report=this.#h.physicalExperimentPort.compare(contexts,cp(p.campaign));}catch(e){if(!(e instanceof RangeError)||!/^HYDROS PRAXIS:/.test(e.message))throw e;return {id:q.id,status:'refused-admission'};}
    }
    const e={version:1,pin:this.#pin,id:q.id,observer:q.observer,tick:q.tick,contexts:cp(src.contexts),campaign:cp(src.campaign),report:cp(src.report)};r={evidence:e,provenance:hash(e)};this.#validate(r);
    check(session.publicView().tick===q.tick,'barrier');await this.#store.commit({version:1,records:[...h.records,r]});
   }
   const f={...this.#validate(r),tick:q.tick};check(session.publicView().tick===q.tick,'barrier');const ack=session.recordSynergia(q.observer,f);check(ack?.id===q.id&&ack.status==='recorded','learning');
   return {id:q.id,status:'recorded',provenance:r.provenance};
  }finally{this.#busy=false;}
 }
}
