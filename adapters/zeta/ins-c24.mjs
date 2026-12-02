// INS-C24: replay native sandbox evidence before delivering a local observation.
import {nativeFabricationAuthorityDigest as hash} from './native-fabrication-transaction.mjs';
const check=(b,m)=>{if(!b)throw Error('INS-C24 COUPLING: '+m);};
const cp=structuredClone,nat=x=>Number.isSafeInteger(x)&&x>=0,id=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,95}$/.test(x);
export class InstrumentExperiments{
 #h;#m;#pins;#read;#bind;#local;#store;#busy=false;
 constructor({hydros,morphos,pins,readExperiment,bindActor,observeLocally,store}){
  check(typeof hydros?.cinematicaPhysicalWorldPort?.restore==='function'&&typeof morphos?.exportInstrumentEvidence==='function'&&typeof morphos?.verifyInstrumentedCut==='function','native providers');
  check(pins&&Object.keys(pins).sort().join(',')==='hydros,morphos'&&Object.values(pins).every(x=>/^[a-f0-9]{40}$/.test(x)),'pins');
  check([readExperiment,bindActor,observeLocally,store?.load,store?.commit].every(f=>typeof f==='function'),'host ports');
  this.#h=hydros;this.#m=morphos;this.#pins=cp(pins);this.#read=readExperiment;this.#bind=bindActor;this.#local=observeLocally;this.#store=store;
 }
 #validate(r){
  const e=r?.evidence;check(e?.version===1&&hash(e)===r.provenance&&hash(e.pins)===hash(this.#pins)&&id(e.id)&&nat(e.tick)&&typeof e.observer==='string'&&/^.+:human:[1-9][0-9]*$/.test(e.observer)&&e.protocol.actorId===e.actor,'provenance');
  const native=this.#m.verifyInstrumentedCut(this.#h,e.worldId,cp(e.baseline),cp(e.protocol),cp(e.record));
  const result=this.#m.exportInstrumentEvidence(this.#h,e.worldId,cp(e.baseline),cp(e.protocol),native);
  check(hash(result)===hash(e.exported)&&result.personalEvidence===false&&native.liveAdmission===null,'native export');
  const s=this.#h.cinematicaPhysicalWorldPort.restore(cp(e.baseline));
  return {contract:'INS-C24-local-observation-v1',id:e.id,observer:e.observer,observedTick:e.tick,provenance:r.provenance,context:{baselineDigest:hash(e.baseline),geometry:cp(native.initialContacts.geometry),materialDigest:hash(s.matter.materials),providerDigest:hash(e.pins)},evidence:cp(result)};
 }
 async history(){
  const h=await this.#store.load();check(h?.version===1&&Array.isArray(h.records),'journal');const ids=new Set();
  for(const r of h.records){this.#validate(r);check(!ids.has(r.evidence.id),'duplicate id');ids.add(r.evidence.id);}return cp(h);
 }
 async observe(session,{id:trialId,observer,tick}){
  check(!this.#busy,'concurrent observation');this.#busy=true;
  try{
   const v=session.publicView();if(!id(trialId)||!nat(tick)||v.tick!==tick||!v.individuals.some(a=>a.id===observer))return {id:trialId,status:'refused-observation'};
   const h=await this.history();let r=h.records.find(r=>r.evidence.id===trialId);
   if(r&&r.evidence.observer!==observer)return {id:trialId,status:'refused-observation'};
   if(!r){
    const src=await this.#read({id:trialId,observer,tick}),actor=await this.#bind(observer,tick);
    if(!src||src.tick!==tick||!id(actor)||src.protocol?.actorId!==actor)return {id:trialId,status:'refused-observation'};
    if(await this.#local({id:trialId,observer,tick,worldId:src.worldId,protocol:cp(src.protocol)})!==true)return {id:trialId,status:'not-observed'};
    const {worldId,baseline,protocol,record}=cp(src),native=this.#m.verifyInstrumentedCut(this.#h,worldId,baseline,protocol,record);
    const exported=this.#m.exportInstrumentEvidence(this.#h,worldId,baseline,protocol,native);
    const e={version:1,id:trialId,observer,tick,actor,pins:cp(this.#pins),worldId,baseline,protocol,record:native,exported};
    r={evidence:e,provenance:hash(e)};this.#validate(r);
    check(session.publicView().tick===tick,'barrier moved');await this.#store.commit({version:1,records:[...h.records,r]});
   }else if(await this.#local({id:trialId,observer,tick,worldId:r.evidence.worldId,protocol:cp(r.evidence.protocol)})!==true)return {id:trialId,status:'not-observed'};
   const feedback={...this.#validate(r),observedTick:tick};
   check(session.publicView().tick===tick&&typeof session.recordInstrumentExperience==='function','learning port or barrier');
   const ack=session.recordInstrumentExperience(observer,feedback);check(ack?.id===trialId&&ack.status==='recorded','learning acknowledgment');
   return {id:trialId,status:'recorded',provenance:r.provenance,feedback};
  }finally{this.#busy=false;}
 }
}
