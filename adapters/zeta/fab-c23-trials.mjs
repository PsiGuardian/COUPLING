// FAB-C23: detached native transaction replay, provenance, private ZETA feedback.
// The inventory authority and design observation reader are trusted host ports;
// no caller-provided inventory snapshots or claimed receipts are accepted.
import {createHash} from 'node:crypto';
const check=(b,m)=>{if(!b)throw Error('FAB-C23 COUPLING: '+m);};
const cp=structuredClone,nat=x=>Number.isSafeInteger(x)&&x>=0,token=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,95}$/.test(x);
const order=(a,b)=>a<b?-1:a>b?1:0;
const canonical=x=>Array.isArray(x)?x.map(canonical):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort(order).map(k=>[k,canonical(x[k])])):x;
const json=x=>JSON.stringify(canonical(x)),eq=(a,b)=>json(a)===json(b);
const hash=x=>createHash('sha256').update(json(x)).digest('hex');
function request(x){
 check(x&&Object.keys(x).sort().join(',')==='designId,id,observer,stockIds,tick'&&token(x.id)&&typeof x.observer==='string'&&/^.+:human:[1-9][0-9]*$/.test(x.observer)&&nat(x.tick)&&token(x.designId)&&Array.isArray(x.stockIds)&&x.stockIds.length>=1&&x.stockIds.length<=128&&x.stockIds.every(token)&&new Set(x.stockIds).size===x.stockIds.length,'request');
 return {...cp(x),stockIds:[...x.stockIds].sort(order)};
}
function registry(m,records){check(Array.isArray(records),'registry records');const r=new m.MaterialRegistry();for(const x of records)r.register(cp(x));check(eq(r.snapshot(),records),'canonical registry');return r;}
function project(record){
 const {request:q,actor,baseline,trial}=record.evidence,p=trial.plan;
 const stock=q.stockIds.map(id=>baseline.state.items.find(x=>x.id===id));
 const owner=baseline.state.report.owners.find(x=>x.id===actor);
 check(owner&&stock.every(x=>x&&x.owner===actor),'stock authority');
 const ids=new Map(q.stockIds.map((id,i)=>[id,'s'+i])),method=[];
 for(const [i,o] of p.operations.entries()){
  const c=o.command,inputs=c.inputIds.map(id=>ids.get(id));check(inputs.every(Boolean),'operation references');
  const op={kind:c.kind,inputs,...(c.kind==='cut'?{axis:c.axis,atMm:c.atMm}:{})};
  method.push(op);c.outputIds.forEach((id,j)=>ids.set(id,'o'+i+':'+j));
 }
 return {contract:'FAB-C23-observation-v1',id:q.id,observer:q.observer,tick:q.tick,provenance:record.provenance,context:{targets:p.targets.map(t=>({ref:cp(t.physicalRef),sizeMm:cp(t.sizeMm)})),stock:stock.map(x=>({kind:x.kind,parts:cp(x.parts)})),energyUJ:owner.energyUJ,capabilities:[...owner.capabilities].sort(order),materialDigest:hash(baseline.initial.materials),policyDigest:hash(baseline.initial.policy)},method,status:trial.status,committed:trial.journal.length,workSpentUJ:trial.workSpentUJ,refusal:trial.refusal?{index:p.operations.findIndex(o=>o.id===trial.refusal.operationId),reason:trial.refusal.reason}:null,missing:p.missing.map(id=>p.targets.findIndex(t=>t.id===id))};
}
export class FabC23Trials{
 #h;#m;#pins;#inventory;#design;#bind;#authorize;#store;#busy=false;
 constructor({hydros,morphos,pins,readInventory,readDesign,bindActor,authorize,store}){
  check(typeof hydros?.HydrosTransformation?.restore==='function'&&typeof morphos?.trialFabricationProcess==='function'&&typeof morphos?.verifyFabricationProcess==='function'&&typeof morphos?.MaterialRegistry==='function','native providers');
  check(pins&&Object.keys(pins).sort().join(',')==='hydros,morphos,observation'&&Object.values(pins).every(x=>/^[a-f0-9]{40}$/.test(x)),'provider provenance pins');
  check([readInventory,readDesign,bindActor,authorize,store?.load,store?.commit].every(f=>typeof f==='function'),'host ports');
  this.#h=hydros;this.#m=morphos;this.#pins=cp(pins);this.#inventory=readInventory;this.#design=readDesign;this.#bind=bindActor;this.#authorize=authorize;this.#store=store;
 }
 #validate(record){
  const e=record?.evidence;check(e?.version===1&&eq(e.pins,this.#pins)&&hash(e)===record.provenance,'provenance mismatch');
  const q=request(e.request);check(eq(q,e.request)&&e.options.actor===e.actor&&eq(e.options.stockIds,q.stockIds)&&e.options.namespace==='fab-'+hash(q).slice(0,32)&&e.assemblyPlan.designId===q.designId,'request binding');
  const w=this.#h.HydrosTransformation.restore(cp(e.baseline));check(eq(w.snapshot(),e.baseline)&&q.stockIds.every(id=>w.get(id).owner===e.actor),'baseline stock');
  const r=registry(this.#m,e.registryRecords);
  const trial=this.#m.verifyFabricationProcess(this.#h,cp(e.baseline),cp(e.sources),cp(e.assemblyPlan),r,cp(e.options),cp(e.trial));
  check(eq(trial,e.trial)&&trial.liveAdmission===null&&trial.physicalPlacement===null&&trial.mechanicalCohesion===null,'sandbox boundary');
  check(eq(record.feedback,project(record)),'feedback mismatch');return true;
 }
 async history(){
  const h=await this.#store.load();check(h?.version===1&&Array.isArray(h.records),'journal');
  const ids=new Set();for(const r of h.records){this.#validate(r);check(!ids.has(r.evidence.request.id),'duplicate id');ids.add(r.evidence.request.id);}
  return cp(h);
 }
 // Called inside FabricatioDriver's existing UNIVERSALIS barrier. No submit()
 // into the live material ledger: these native commits occur in a detached trial.
 async trial(session,raw){
  check(!this.#busy,'concurrent trial');this.#busy=true;
  try{
   const q=request(raw),v=session.publicView();check(v.tick===q.tick&&v.individuals.some(a=>a.id===q.observer),'stale or absent observer');
   const h=await this.history();let record=h.records.find(r=>r.evidence.request.id===q.id);
   if(record){check(eq(record.evidence.request,q),'request id conflict');}
   else {
    check(await this.#authorize(cp(q))===true,'unobservable or unauthorized request');
    const actor=await this.#bind(q.observer,q.tick);check(token(actor),'actor binding');
    const inventory=await this.#inventory({observer:q.observer,tick:q.tick}),design=await this.#design({observer:q.observer,tick:q.tick,designId:q.designId});
    check(inventory?.tick===q.tick&&token(inventory.scope)&&design?.tick===q.tick&&token(design.scope)&&design.assemblyPlan?.designId===q.designId,'stale inventory or design source');
    const baseline=cp(inventory.baseline),w=this.#h.HydrosTransformation.restore(cp(baseline));
    check(eq(w.snapshot(),baseline)&&q.stockIds.every(id=>w.get(id).owner===actor)&&w.report().owners.some(o=>o.id===actor),'native ownership');
    const records=cp(design.registryRecords),reg=registry(this.#m,records),sources=cp(design.sources),assemblyPlan=cp(design.assemblyPlan),options={actor,namespace:'fab-'+hash(q).slice(0,32),stockIds:cp(q.stockIds)};
    const trial=this.#m.trialFabricationProcess(this.#h,cp(baseline),cp(sources),cp(assemblyPlan),reg,cp(options));
    const evidence={version:1,pins:cp(this.#pins),request:q,actor,inventoryScope:inventory.scope,observationScope:design.scope,baseline,sources,assemblyPlan,registryRecords:records,options,trial};
    record={evidence,provenance:hash(evidence)};record.feedback=project(record);this.#validate(record);
    check(session.publicView().tick===q.tick,'barrier moved');
    // Persist full provenance before handing the reduced observer-local feedback
    // to cognition. A retry in the same barrier is idempotent.
    await this.#store.commit({version:1,records:[...h.records,cp(record)]});
   }
   check(session.publicView().tick===q.tick,'barrier moved before feedback');
   check(typeof session.recordFabricationExperience==='function','ZETA learning port');
   const result=session.recordFabricationExperience(q.observer,cp(record.feedback));check(result?.status==='recorded'&&result.id===q.id,'learning acknowledgment');
   return {id:q.id,tick:q.tick,status:record.evidence.trial.status,provenance:record.provenance,feedback:cp(record.feedback),liveAdmission:null};
  }finally{this.#busy=false;}
 }
}
