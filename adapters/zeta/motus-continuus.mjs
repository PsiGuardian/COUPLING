// Bounded native dynamic admission. One CAS world, no second solver or clock.
import {createHash} from 'node:crypto';
const check=(b,m)=>{if(!b)throw RangeError('MOTUS CONTINUUS: '+m);};
const cp=structuredClone,nat=x=>Number.isSafeInteger(x)&&x>=0,id=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,47}$/.test(x);
const canon=x=>Array.isArray(x)?x.map(canon):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canon(x[k])])):x;
const hash=x=>createHash('sha256').update(JSON.stringify(canon(x))).digest('hex'),eq=(a,b)=>hash(a)===hash(b);
const vec=x=>Array.isArray(x)&&x.length===3&&x.every(Number.isFinite);
export function motionRequest(q){
 check(q&&Object.keys(q).sort().join(',')==='bodyId,durationS,expectedRevision,forceN,id,iterations,maxSubsteps,maxWorkUJ,minSubsteps,observer,scope,tick,torqueNm'&&id(q.id)&&id(q.scope)&&typeof q.observer==='string'&&/^.+:human:[1-9][0-9]*$/.test(q.observer)&&nat(q.tick)&&nat(q.expectedRevision)&&id(q.bodyId)&&Number.isFinite(q.durationS)&&q.durationS>=1e-6&&q.durationS<=1&&nat(q.minSubsteps)&&nat(q.maxSubsteps)&&q.minSubsteps>=1&&q.minSubsteps<=q.maxSubsteps&&q.maxSubsteps<=128&&nat(q.iterations)&&q.iterations>=1&&q.iterations<=64&&nat(q.maxWorkUJ)&&vec(q.forceN)&&vec(q.torqueNm),'request');
 return cp(q);
}
export function prepareMotion(h,state,q,actor){
 check(h?.dynamicCompositionPort?.version===1&&state.revision===q.expectedRevision,'provider or revision');
 const a=state.matter.actors.find(x=>x.id===actor),b=state.mechanics.bodies.find(x=>x.id===q.bodyId);
 check(a&&b&&!b.fixed&&state.actorBindings.some(x=>x.actorId===actor&&x.bodyId===q.bodyId)&&!state.locomotion?.some(x=>x.actorId===actor),'primary actor binding; native locomotion controller excluded');
 check(Math.hypot(...q.forceN)<=a.forceN&&Math.hypot(...q.torqueNm)<=a.torqueNm&&q.maxWorkUJ<=a.workUJ,'actor capacity');
 const plan={version:1,id:'mtc:'+q.id,expectedRevision:q.expectedRevision,maxDurationS:q.durationS,maxCommands:1,maxTransitions:2,budgets:[{actorId:actor,maxWorkUJ:q.maxWorkUJ}],entry:'move',nodes:[{id:'move',kind:'primitive',primitive:{kind:'stable-advance',durationS:q.durationS,minSubsteps:q.minSubsteps,maxSubsteps:q.maxSubsteps,iterations:q.iterations,wrenches:[{actor,forceN:cp(q.forceN),torqueNm:cp(q.torqueNm)}]},next:'done'},{id:'done',kind:'finish',conditions:[]}]};
 const p=h.dynamicCompositionPort.prepareMotus(state,plan),v=h.cinematicaPhysicalWorldPort,after=v.restore(p.checkpoint),beforeAudit=v.audit(state),afterAudit=v.audit(after),f=p.frames[0];
 check(p.committed===false&&p.expectedRevision===state.revision&&p.finalRevision===state.revision+1&&p.frames.length===1&&f.command.kind==='advance'&&f.previous.revision===state.revision&&f.observation.revision===after.revision&&p.receipt.physicalDurationS>0&&eq(beforeAudit.constituentG,afterAudit.constituentG)&&beforeAudit.workRemainingUJ-afterAudit.workRemainingUJ===p.receipt.workUJ,'native closure');
 const end=after.mechanics.bodies.find(x=>x.id===q.bodyId);check(end&&vec(b.positionM)&&vec(end.positionM),'body continuity');
 return {prepared:p,measurement:{bodyId:q.bodyId,before:cp(b.positionM),after:cp(end.positionM),deltaM:end.positionM.map((x,i)=>x-b.positionM[i]),durationS:p.receipt.physicalDurationS,substeps:f.command.substeps,workUJ:p.receipt.workUJ}};
}
export function verifyMotionHistory(h,pin,records,state,scope){
 check(Array.isArray(records),'ledger');const ids=new Set();let revision=-1;
 for(const r of records){
  const e=r?.evidence;check(e?.version===1&&e.pin===pin&&hash(e)===r.provenance,'provenance');
  const q=motionRequest(e.request),before=h.cinematicaPhysicalWorldPort.restore(cp(e.before));check(q.scope===scope&&!ids.has(q.id)&&q.expectedRevision>=revision&&eq(h.cinematicaPhysicalWorldPort.checkpoint(before),e.before),'chronology');
  const p=prepareMotion(h,before,q,e.actor);check(eq(p,e.result)&&p.prepared.finalRevision<=state.revision,'native replay');
  const stage=p.prepared.receipt.stages[0],j=state.journal.find(x=>x.id===stage.command.id);
  check(j&&eq(j.receipt,stage.receipt)&&eq(JSON.parse(j.command),stage.command),'missing native receipt');ids.add(q.id);revision=p.prepared.finalRevision;
 }
 return true;
}
export class MotusContinuus{
 #h;#tx;#authority;#bind;#authorize;#local;#pin;#busy=false;
 constructor({hydros,transactions,authority,bindActor,authorize,observeLocally=null,pin}){
  check(hydros?.dynamicCompositionPort?.version===1&&typeof transactions?.inspect==='function'&&[authority?.load,authority?.compareAndSwap,bindActor,authorize].every(x=>typeof x==='function')&&/^[a-f0-9]{40}$/.test(pin),'providers');this.#h=hydros;this.#tx=transactions;this.#authority=authority;this.#bind=bindActor;this.#authorize=authorize;check(observeLocally===null||typeof observeLocally==='function','local observer');this.#local=observeLocally;this.#pin=pin;
 }
 usesTransactions(tx){return tx===this.#tx;}
 async deliver(session,id){
  const a=await this.#tx.inspect(),r=(a.motionRecords??[]).find(r=>r.evidence.request.id===id);if(!r)return {id,status:'not-found'};
  const e=r.evidence,q=e.request,v=session.publicView();if(v.tick<q.tick||!v.individuals.some(a=>a.id===q.observer))return {id,status:'observer-unavailable'};
  const feedback={contract:'MOTUS-local-observation-v1',id,scope:q.scope,observer:q.observer,provenance:r.provenance,observedTick:v.tick,transactionTick:q.tick,baseRevision:q.expectedRevision,finalRevision:e.result.prepared.finalRevision,measurement:cp(e.result.measurement)};
  if(this.#local===null||await this.#local({observer:q.observer,tick:v.tick,feedback:cp(feedback)})!==true)return {id,status:'not-observed'};
  check(session.publicView().tick===v.tick&&typeof session.recordMotionExperience==='function','observation barrier');const ack=session.recordMotionExperience(q.observer,feedback);check(ack?.id===id&&ack.status==='recorded','learning acknowledgment');
  return {id,status:'recorded',provenance:r.provenance};
 }
 async execute(session,raw){
  check(!this.#busy,'reentrant');this.#busy=true;
  try{
   const q=motionRequest(raw),v=session.publicView();if(v.tick!==q.tick||!v.individuals.some(a=>a.id===q.observer))return {id:q.id,status:'refused-admission',reason:'stale or absent observer'};
   const a=await this.#tx.inspect();check(a.scope===q.scope,'scope');const state=this.#h.cinematicaPhysicalWorldPort.restore(cp(a.checkpoint)),records=a.motionRecords??[];verifyMotionHistory(this.#h,this.#pin,records,state,a.scope);
   const old=records.find(r=>r.evidence.request.id===q.id);
   if(old)return eq(old.evidence.request,q)?{id:q.id,status:'committed',provenance:old.provenance,measurement:cp(old.evidence.result.measurement)}:{id:q.id,status:'refused-admission',reason:'id conflict'};
   if(state.revision!==q.expectedRevision)return {id:q.id,status:'revision-conflict',currentRevision:state.revision};
   const actor=await this.#bind(q.observer,q.tick,q.scope);if(await this.#authorize({request:cp(q),actor,worldRevision:state.revision})!==true)return {id:q.id,status:'refused-admission',reason:'unauthorized'};
   let result;try{result=prepareMotion(this.#h,state,q,actor);}catch(e){if(!(e instanceof RangeError))throw e;return {id:q.id,status:'refused',reason:String(e)};}
   const e={version:1,pin:this.#pin,request:q,actor,before:cp(a.checkpoint),result},record={evidence:e,provenance:hash(e)};
   const next={...cp(a),checkpoint:cp(result.prepared.checkpoint),motionRecords:[...cp(records),record]};
   check(session.publicView().tick===q.tick,'barrier changed');const ok=await this.#authority.compareAndSwap(hash(a),next);check(typeof ok==='boolean','CAS');
   return ok?{id:q.id,status:'committed',provenance:record.provenance,measurement:cp(result.measurement)}:{id:q.id,status:'publication-conflict'};
  }finally{this.#busy=false;}
 }
}
