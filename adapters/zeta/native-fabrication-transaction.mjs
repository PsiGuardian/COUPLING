// FABRICATIO D admission: one authoritative world checkpoint and journal CAS.
// No promotion of detached FAB-C23 receipts into live physical effects.
import {createHash} from 'node:crypto';
import {manipulationRequest,prepareManipulation,verifyManipulationHistory} from './manipulatio.mjs';
import {regulationSource} from './regulatio.mjs';
import {admitCoordination} from './coordinatio.mjs';
import {gestureRequest,prepareGesture,verifyGestureHistory,correctionSource} from './gestus-vivens.mjs';
import {verifyMotionHistory} from './motus-continuus.mjs';
import {praxisEvent,praxisState,permitsPraxis} from './praxis.mjs';
import {reservationRequest,reservationState,reservationConflict,availableReservationResources} from './reservatio.mjs';
class FabricationBoundaryError extends Error{}
const check=(b,m)=>{if(!b)throw new FabricationBoundaryError('FABRICATIO TRANSACTIO: '+m);};
const denied=(q,reason)=>({id:typeof q?.id==='string'?q.id:null,status:'refused-admission',reason});
const cp=structuredClone,nat=x=>Number.isSafeInteger(x)&&x>=0,id=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,95}$/.test(x);
const order=(a,b)=>a<b?-1:a>b?1:0;
const canonical=x=>Array.isArray(x)?x.map(canonical):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort(order).map(k=>[k,canonical(x[k])])):x;
const json=x=>JSON.stringify(canonical(x)),eq=(a,b)=>json(a)===json(b),hash=x=>createHash('sha256').update(json(x)).digest('hex');
const digest=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
function request(x){
 check(x&&['expectedRevision,id,observer,plan,resources,scope,sourceProvenance,tick','continuationOf,expectedRevision,id,observer,plan,resources,scope,sourceProvenance,tick','expectedRevision,id,instrumentAdmission,observer,plan,resources,scope,sourceProvenance,tick'].includes(Object.keys(x).sort().join(','))&&id(x.id)&&id(x.scope)&&typeof x.observer==='string'&&/^.+:human:[1-9][0-9]*$/.test(x.observer)&&nat(x.tick)&&nat(x.expectedRevision)&&(x.sourceProvenance===null||digest(x.sourceProvenance)),'request');
 check(x.continuationOf===undefined||digest(x.continuationOf),'continuation provenance');
 check(x.plan?.id===x.id&&x.plan.expectedRevision===x.expectedRevision&&Array.isArray(x.plan.stages)&&x.plan.stages.length>=1&&x.plan.stages.length<=32,'native plan');
 check(Array.isArray(x.resources)&&x.resources.length>=1&&x.resources.length<=128&&x.resources.every(y=>id(y?.slotId)&&nat(y.massG)&&Object.keys(y).sort().join(',')==='massG,slotId')&&new Set(x.resources.map(y=>y.slotId)).size===x.resources.length,'resource claims');
 if(x.instrumentAdmission!==undefined){
  const i=x.instrumentAdmission;
  check(i&&['accessEvidence,declaredCutAreaM2,hypothesisDigest,instrumentBodyId,leaseId,newBodyId,sourceEvidence,targetBodyId','accessEvidence,declaredCutAreaM2,hypothesisDigest,instrumentBodyId,leaseId,newBodyId,praxis,sourceEvidence,targetBodyId'].includes(Object.keys(i).sort().join(','))&&id(i.leaseId)&&digest(i.hypothesisDigest)&&[i.instrumentBodyId,i.targetBodyId,i.newBodyId].every(id)&&new Set([i.instrumentBodyId,i.targetBodyId,i.newBodyId]).size===3&&typeof i.sourceEvidence==='string'&&i.sourceEvidence.length>0&&i.sourceEvidence.length<=256&&Array.isArray(i.accessEvidence)&&i.accessEvidence.length===2&&i.accessEvidence.every(s=>typeof s==='string'&&s.length>0&&s.length<=256)&&Number.isFinite(i.declaredCutAreaM2)&&i.declaredCutAreaM2>0,'instrument admission declaration');
  if(i.praxis!==undefined)check(i.praxis&&Object.keys(i.praxis).sort().join(',')==='activityId,attempt,cursor'&&id(i.praxis.activityId)&&nat(i.praxis.attempt)&&nat(i.praxis.cursor),'praxis reference');
  const [g,c,r]=x.plan.stages.map(s=>s.command);
  check(x.plan.stages.length===3&&g?.kind==='funded-constrain'&&g.body===i.instrumentBodyId&&c?.kind==='cut-solid-body'&&c.cutMode==='convex-plane-v1'&&c.constitutiveMode==='uniaxial-elastic-envelope-v1'&&c.toolBodyId===i.instrumentBodyId&&c.bodyId===i.targetBodyId&&c.newBodyId===i.newBodyId&&c.gripGroup===g.group&&r?.kind==='release-constraint'&&r.group===g.group&&x.resources.length===2&&[i.instrumentBodyId,i.targetBodyId].every(id=>x.resources.some(r=>r.slotId===id)),'instrument plan correspondence');
 }
 return {...cp(x),resources:cp(x.resources).sort((a,b)=>order(a.slotId,b.slotId))};
}
function authenticate(q,actor,state,observation){
 check(state.revision===q.expectedRevision&&observation.revision===state.revision&&state.matter.actors.some(a=>a.id===actor),'revision or actor binding');
 const claims=new Map(q.resources.map(x=>[x.slotId,x])),slots=new Map(observation.slots.map(x=>[x.slotId,x]));
 for(const [k,x] of claims){
  const s=slots.get(k);check(s&&s.massG===x.massG&&s.massG>0&&s.representation!=='reserved-bond-deposit'&&s.anatomicalOwnerActorId===null&&s.heldBy.length===0,'stock unavailable or reserved: '+k);
 }
 const bodies=new Map(observation.slots.filter(x=>x.body).map(x=>[x.body.id,x]));
 const live=new Set([...claims.keys()].filter(k=>slots.get(k).body!==null)),created=new Set(),grips=new Map();
 const used=new Set();
 const useBody=k=>{check(id(k)&&live.has(k),'undeclared or unmapped workpiece '+k);if(claims.has(k))used.add(k);};
 const useGrip=(group,body)=>check(grips.get(group)===body,'grip not established in transaction');
 check(Array.isArray(q.plan.budgets)&&q.plan.budgets.length===1&&q.plan.budgets[0]?.actorId===actor&&nat(q.plan.budgets[0].maxWorkUJ),'single actor budget');
 for(const stage of q.plan.stages){
  const c=stage?.command;check(c?.actor===actor,'foreign stage actor');
  switch(c.kind){
   case 'materialize-solid-stock':
    check(claims.has(c.slotId)&&!live.has(c.slotId)&&slots.get(c.slotId).body===null,'materialization stock');used.add(c.slotId);live.add(c.slotId);break;
   case 'funded-constrain':
    useBody(c.body);check(id(c.group)&&!grips.has(c.group)&&!state.mechanics.grips.some(g=>g.group===c.group),'fresh grip');
    if(c.manipulatorBody!==undefined)check(bodies.get(c.manipulatorBody)?.anatomicalOwnerActorId===actor,'foreign manipulator');
    grips.set(c.group,c.body);break;
   case 'cut-solid-body':
    useBody(c.bodyId);useBody(c.toolBodyId);useGrip(c.gripGroup,c.toolBodyId);
    check(id(c.newBodyId)&&!slots.has(c.newBodyId)&&!created.has(c.newBodyId),'fresh cut output');created.add(c.newBodyId);live.add(c.newBodyId);break;
   case 'funded-attach-joint':
    useBody(c.a);useBody(c.b);useBody(c.connectorBodyId);useGrip(c.gripGroup,c.connectorBodyId);break;
   case 'release-constraint':
    check(grips.has(c.group),'undeclared grip release');grips.delete(c.group);break;
   default:check(false,'unsupported fabrication stage '+c.kind);
  }
 }
 check(used.size===claims.size,'unused resource claim');
}
function instrumentWitness(q,prepared){
 if(!q.instrumentAdmission)return true;
 const i=q.instrumentAdmission,r=prepared.receipt.stages[1].receipt.result;
 return r?.constitutive?.admissible===true&&r.toolBodyId===i.instrumentBodyId&&r.bodyId===i.targetBodyId&&r.newBodyId===i.newBodyId&&Math.abs(r.cutAreaM2-i.declaredCutAreaM2)<=1e-9*Math.max(1,i.declaredCutAreaM2);
}
function continuation(q,actor,records){
 if(q.continuationOf===undefined)return true;
 const parent=records.find(r=>r.provenance===q.continuationOf),e=parent?.evidence;
 if(!e||e.status!=='committed'||e.actor!==actor||e.request.observer!==q.observer||e.request.scope!==q.scope||e.request.tick>=q.tick||e.prepared.finalRevision>q.expectedRevision)return false;
 if(records.some(r=>r.evidence.status==='committed'&&r.evidence.request.continuationOf===q.continuationOf))return false;
 // At least one actual prior workpiece or output must be claimed again.
 const prior=new Set(e.request.resources.map(r=>r.slotId));for(const d of e.prepared.delta)if(d.after)prior.add(d.slotId);
 return q.resources.some(r=>prior.has(r.slotId));
}
export class NativeFabricationTransactions{
 #p;#f;#hydros;#authority;#bind;#authorize;#source;#pin;#authorizeReservation;#authorizePraxis;#gesture;#authorizeManipulation;#observeManipulation;#busy=false;
 constructor({hydros,authority,bindActor,authorize,sourceHistory=null,authorizeReservation=null,authorizePraxis=null,gesture=null,authorizeManipulation=null,observeManipulation=null,pin}){
  check(hydros?.cinematicaPhysicalWorldPort?.version===5&&hydros?.fabricationPort?.version===1,'native HYDROS v5 fabrication port');
  check([authority?.load,authority?.compareAndSwap,bindActor,authorize].every(x=>typeof x==='function')&&(sourceHistory===null||typeof sourceHistory==='function')&&/^[a-f0-9]{40}$/.test(pin),'authority ports');
  this.#hydros=hydros;this.#p=hydros.cinematicaPhysicalWorldPort;this.#f=hydros.fabricationPort;this.#authority=authority;this.#bind=bindActor;this.#authorize=authorize;this.#source=sourceHistory;this.#pin=pin;check(authorizeReservation===null||typeof authorizeReservation==='function','reservation authorizer');this.#authorizeReservation=authorizeReservation;check(authorizePraxis===null||typeof authorizePraxis==='function','praxis authorizer');this.#authorizePraxis=authorizePraxis;check(gesture===null||typeof gesture.morphos?.bindGestureTargets==='function'&&typeof gesture.authorize==='function'&&(gesture.observeLocally===undefined||typeof gesture.observeLocally==='function')&&/^[a-f0-9]{40}$/.test(gesture.pin),'gesture provider');this.#gesture=gesture;check(authorizeManipulation===null||typeof authorizeManipulation==='function','manipulation authorizer');this.#authorizeManipulation=authorizeManipulation;check(observeManipulation===null||typeof observeManipulation==='function','manipulation observer');this.#observeManipulation=observeManipulation;
 }
 #validateRecord(r){
  const e=r?.evidence;check(e?.version===1&&e.pin===this.#pin&&hash(e)===r.provenance,'record integrity');
  const q=request(e.request);check(eq(q,e.request),'canonical request');
  const s=this.#p.restore(cp(e.before));authenticate(q,e.actor,s,this.#f.observe(s));
  if(e.status==='committed'){
   const candidate=this.#f.prepare(s,cp(q.plan));check(candidate.committed===false&&eq(candidate,e.prepared)&&instrumentWitness(q,candidate),'native replay mismatch');
  }else{
   check(e.status==='refused'&&e.prepared===null&&typeof e.reason==='string','refusal');
   let reason=null;try{const p=this.#f.prepare(s,cp(q.plan));if(!instrumentWitness(q,p))throw RangeError('instrument cut area or constitutive witness mismatch');}catch(err){if(!(err instanceof RangeError))throw err;reason=String(err);}
   check(reason===e.reason,'refusal replay mismatch');
  }
  return e;
 }
 async #read(){
  const a=await this.#authority.load();check(a?.version===1&&id(a.scope)&&Array.isArray(a.records),'authority record');
  const state=this.#p.restore(cp(a.checkpoint));check(eq(this.#p.checkpoint(state),a.checkpoint),'native checkpoint');
  const events=(a.praxisEvents??[]).map((r,index)=>{const e=r?.evidence;check(e?.version===1&&e.pin===this.#pin&&hash(e)===r.provenance&&e.cursor===index+1&&e.request.expectedRevision<=state.revision,'praxis integrity');return e;});
  praxisState(events,a.records,a.scope);
  const ids=new Set(),prior=[];
  for(const r of a.records){
   const e=this.#validateRecord(r);check(e.request.scope===a.scope&&!ids.has(e.request.id)&&e.request.expectedRevision<=state.revision,'record scope or order');ids.add(e.request.id);check(continuation(e.request,e.actor,prior),'invalid continuation');check(permitsPraxis(events,prior,e.request,e.actor,{historical:true}),'invalid praxis history');prior.push(r);
   if(e.status==='committed'){
    check(e.prepared.finalRevision<=state.revision,'receipt revision');
    for(const stage of e.prepared.receipt.stages){const n=state.journal.find(x=>x.id===stage.command.id);check(n&&eq(n.receipt,stage.receipt)&&eq(JSON.parse(n.command),stage.command),'receipt missing from authority');}
   }
  }
  if(a.reservationEvents!==undefined){
   check(Array.isArray(a.reservationEvents),'reservation ledger');
   const events=[];
   for(const r of a.reservationEvents){
    const e=r?.evidence;check(e?.version===1&&e.pin===this.#pin&&hash(e)===r.provenance,'reservation integrity');
    const q=reservationRequest(e.request),s=this.#p.restore(cp(e.before));
    check(eq(q,e.request)&&q.scope===a.scope&&q.expectedRevision===s.revision&&s.revision<=state.revision&&eq(this.#p.checkpoint(s),e.before),'reservation checkpoint');
    if(q.kind==='reserve')check(availableReservationResources(q,s,this.#f.observe(s),e.actor),'reserved stock witness');
    events.push({request:q,actor:e.actor});
   }
   reservationState(events,events.at(-1)?.request.tick??0,a.scope);
  }
  if(a.motionRecords!==undefined)verifyMotionHistory(this.#hydros,this.#pin,a.motionRecords,state,a.scope);
  if(a.gestureRecords!==undefined){check(this.#gesture!==null,'gesture provider required');verifyGestureHistory(this.#hydros,this.#gesture.morphos,{hydros:this.#pin,morphos:this.#gesture.pin},a.gestureRecords,state,a.scope,a.manipulationRecords??[],a.reservationEvents??[]);}
  if(a.manipulationRecords!==undefined)verifyManipulationHistory(this.#hydros,this.#pin,a.manipulationRecords,a.reservationEvents??[],state,a.scope);
  return {a,state};
 }
 async deliverManipulation(session,manipulationId){
  const {a}=await this.#read(),r=(a.manipulationRecords??[]).find(r=>r.evidence.request.id===manipulationId);
  if(!r)return {id:manipulationId,status:'not-found'};
  const e=r.evidence,q=e.request,v=session.publicView();
  if(v.tick<q.tick||!v.individuals.some(a=>a.id===q.observer))return {id:manipulationId,status:'observer-unavailable'};
  const feedback={contract:'MANIPULATIO-local-observation-v1',id:q.id,scope:q.scope,observer:q.observer,provenance:r.provenance,transactionTick:q.tick,observedTick:v.tick,baseRevision:q.expectedRevision,finalRevision:q.expectedRevision+1,kind:q.kind,measurement:cp(e.result.measurement)};
  if(this.#observeManipulation===null||await this.#observeManipulation({observer:q.observer,tick:v.tick,feedback:cp(feedback)})!==true)return {id:manipulationId,status:'not-observed'};
  check(session.publicView().tick===v.tick&&typeof session.recordManipulationExperience==='function','manipulation observation barrier');
  const ack=session.recordManipulationExperience(q.observer,feedback);check(ack?.id===manipulationId&&ack.status==='recorded','manipulation acknowledgment');
  return {id:manipulationId,status:'recorded',provenance:r.provenance};
 }
 async commitManipulation(session,raw){
  check(!this.#busy,'reentrant manipulation');this.#busy=true;
  try{
   let q;try{q=manipulationRequest(raw);}catch(e){if(!(e instanceof RangeError))throw e;return denied(raw,e.message);}
   const v=session.publicView();if(v.tick!==q.tick||!v.individuals.some(a=>a.id===q.observer))return denied(q,'stale or absent observer');
   const {a,state}=await this.#read();if(a.scope!==q.scope)return denied(q,'scope mismatch');
   const records=a.manipulationRecords??[],old=records.find(r=>r.evidence.request.id===q.id);
   const report=r=>({id:q.id,status:'committed',provenance:r.provenance,measurement:cp(r.evidence.result.measurement)});
   if(old)return eq(old.evidence.request,q)?report(old):denied(q,'id conflict');
   if(state.revision!==q.expectedRevision)return {id:q.id,status:'revision-conflict',currentRevision:state.revision};
   const actor=await this.#bind(q.observer,q.tick,q.scope);
   if(!id(actor)||this.#authorizeManipulation===null||await this.#authorizeManipulation({request:cp(q),actor,worldRevision:state.revision})!==true)return denied(q,'unauthorized');
   const reservations=a.reservationEvents??[];let result;
   try{result=prepareManipulation(this.#hydros,state,q,actor,records,reservations.map(r=>r.evidence));}catch(e){if(!(e instanceof RangeError))throw e;return denied(q,e.message);}
   const e={version:1,pin:this.#pin,request:q,actor,reservationCursor:reservations.length,before:cp(a.checkpoint),result},r={evidence:e,provenance:hash(e)};
   check(session.publicView().tick===q.tick,'barrier changed');const ok=await this.#authority.compareAndSwap(hash(a),{...cp(a),checkpoint:cp(result.checkpoint),manipulationRecords:[...cp(records),r]});check(typeof ok==='boolean','CAS');
   return ok?report(r):{id:q.id,status:'publication-conflict'};
  }finally{this.#busy=false;}
 }
 async deliverGesture(session,gestureId){
  const {a}=await this.#read(),r=(a.gestureRecords??[]).find(r=>r.evidence.request.id===gestureId);
  if(!r)return {id:gestureId,status:'not-found'};
  const e=r.evidence,q=e.request,v=session.publicView();
  if(v.tick<q.tick||!v.individuals.some(a=>a.id===q.observer))return {id:gestureId,status:'observer-unavailable'};
  const feedback={contract:'GESTUS-local-observation-v1',id:q.id,scope:q.scope,observer:q.observer,provenance:r.provenance,transactionTick:q.tick,observedTick:v.tick,baseRevision:q.expectedRevision,finalRevision:e.result.prepared.finalRevision,durationS:e.result.durationS,workUJ:e.result.workUJ,measurements:cp(e.result.measurements),...(e.result.coordination?{coordination:cp(e.result.coordination)}:{})};
  if(!this.#gesture?.observeLocally||await this.#gesture.observeLocally({observer:q.observer,tick:v.tick,feedback:cp(feedback)})!==true)return {id:gestureId,status:'not-observed'};
  check(session.publicView().tick===v.tick&&typeof session.recordProprioception==='function','proprioceptive observation barrier');
  const ack=session.recordProprioception(q.observer,feedback);check(ack?.id===gestureId&&ack.status==='recorded','proprioceptive acknowledgment');
  return {id:gestureId,status:'recorded',provenance:r.provenance};
 }
 async commitGesture(session,raw,correctionPolicy=null){
  check(!this.#busy,'reentrant gesture');this.#busy=true;
  try{
   if(this.#gesture===null)return denied(raw,'gesture provider absent');
   let q;try{q=gestureRequest(raw);}catch(e){if(!(e instanceof RangeError))throw e;return denied(raw,e.message);}
   const v=session.publicView();if(v.tick!==q.tick||!v.individuals.some(a=>a.id===q.observer))return denied(q,'stale observer');
   const {a,state}=await this.#read();if(a.scope!==q.scope)return denied(q,'scope mismatch');
   const records=a.gestureRecords??[],old=records.find(r=>r.evidence.request.id===q.id);
   const report=r=>({id:q.id,status:'committed',provenance:r.provenance,measurements:cp(r.evidence.result.measurements),workUJ:r.evidence.result.workUJ,durationS:r.evidence.result.durationS,...(r.evidence.result.coordination?{coordination:cp(r.evidence.result.coordination)}:{})});
   if(old)return eq(old.evidence.request,q)?report(old):denied(q,'id conflict');
   if(state.revision!==q.expectedRevision)return {id:q.id,status:'revision-conflict',currentRevision:state.revision};
   const actor=await this.#bind(q.observer,q.tick,q.scope);if(!id(actor)||await this.#gesture.authorize({request:cp(q),actor,worldRevision:state.revision})!==true)return denied(q,'unauthorized');
   if(q.correction){
    if(correctionPolicy===null||typeof session.proprioceptiveCorrection!=='function'||!correctionSource(q,actor,records))return denied(q,'correction source unavailable');
    const selected=session.proprioceptiveCorrection(q.observer,q.correction.jointId,cp(correctionPolicy));if(!selected||!eq(selected,q.correction))return denied(q,'correction no longer locally selected');
   }else if(q.regulation){
    if(correctionPolicy===null||typeof session.regulationProposal!=='function'||!regulationSource(q,actor,records))return denied(q,'regulation source unavailable');
    const selected=session.regulationProposal(q.observer,cp(correctionPolicy));if(!selected||!eq(selected,q.regulation))return denied(q,'regulation no longer locally selected');
   }else if(correctionPolicy!==null)return denied(q,'correction missing');
   let result;try{if(q.holdGroups)admitCoordination(this.#hydros,state,q,actor,a.manipulationRecords??[],(a.reservationEvents??[]).map(r=>r.evidence));result=prepareGesture(this.#hydros,this.#gesture.morphos,state,q,actor);}catch(e){if(!(e instanceof RangeError)&&!/^MORPHOS (GESTUS|COMPOSITIO):/.test(e.message))throw e;return denied(q,String(e));}
   const e={version:1,pins:{hydros:this.#pin,morphos:this.#gesture.pin},request:q,actor,before:cp(a.checkpoint),result,...(q.holdGroups?{reservationCursor:(a.reservationEvents??[]).length}:{})},r={evidence:e,provenance:hash(e)};
   check(session.publicView().tick===q.tick,'barrier changed');const ok=await this.#authority.compareAndSwap(hash(a),{...cp(a),checkpoint:cp(result.prepared.checkpoint),gestureRecords:[...cp(records),r]});check(typeof ok==='boolean','CAS');
   return ok?report(r):{id:q.id,status:'publication-conflict'};
  }finally{this.#busy=false;}
 }
 async praxisHistory(){const {a}=await this.#read();return praxisState((a.praxisEvents??[]).map(r=>r.evidence),a.records,a.scope);}
 async changePraxis(session,raw){
  check(!this.#busy,'reentrant praxis');this.#busy=true;
  try{
   let q;try{q=praxisEvent(raw);}catch(e){if(!(e instanceof RangeError))throw e;return denied(raw,e.message);}
   const v=session.publicView();if(v.tick!==q.tick||!v.individuals.some(a=>a.id===q.observer))return denied(q,'stale or absent observer');
   const {a,state}=await this.#read();if(a.scope!==q.scope)return denied(q,'scope mismatch');
   const records=a.praxisEvents??[],events=records.map(r=>r.evidence),old=records.find(r=>r.evidence.request.id===q.id);
   if(old)return eq(old.evidence.request,q)?{id:q.id,status:'recorded',provenance:old.provenance}:denied(q,'id conflict');
   if(state.revision!==q.expectedRevision)return {id:q.id,status:'revision-conflict',currentRevision:state.revision};
   const actor=await this.#bind(q.observer,q.tick,q.scope);if(!id(actor))return denied(q,'actor binding');
   const e={version:1,pin:this.#pin,request:q,actor,cursor:events.length+1};
   try{praxisState([...events,e],a.records,a.scope);}catch(err){if(!(err instanceof RangeError))throw err;return denied(q,err.message);}
   if(this.#authorizePraxis===null||await this.#authorizePraxis({request:cp(q),actor})!==true)return denied(q,'praxis unauthorized');
   check(session.publicView().tick===q.tick,'barrier changed');
   const r={evidence:e,provenance:hash(e)},ok=await this.#authority.compareAndSwap(hash(a),{...cp(a),praxisEvents:[...cp(records),r]});check(typeof ok==='boolean','CAS result');
   return ok?{id:q.id,status:'recorded',provenance:r.provenance}:{id:q.id,status:'publication-conflict'};
  }finally{this.#busy=false;}
 }
 async reservations(tick){const {a}=await this.#read();return reservationState((a.reservationEvents??[]).map(r=>r.evidence),tick,a.scope);}
 async changeReservation(session,raw){
  check(!this.#busy,'reentrant reservation');this.#busy=true;
  try{
   let q;try{q=reservationRequest(raw);}catch(e){if(!(e instanceof RangeError))throw e;return denied(raw,e.message);}
   const v=session.publicView();if(v.tick!==q.tick||!v.individuals.some(a=>a.id===q.observer))return denied(q,'stale or absent observer');
   const {a,state}=await this.#read();if(a.scope!==q.scope)return denied(q,'scope mismatch');
   const records=a.reservationEvents??[],events=records.map(r=>r.evidence),old=records.find(r=>r.evidence.request.id===q.id);
   if(old)return eq(old.evidence.request,q)?{id:q.id,status:q.kind==='reserve'?'reserved':'released',provenance:old.provenance}:denied(q,'id conflict');
   if(state.revision!==q.expectedRevision)return {id:q.id,status:'revision-conflict',currentRevision:state.revision};
   const actor=await this.#bind(q.observer,q.tick,q.scope);if(!id(actor))return denied(q,'actor binding');
   const observation=this.#f.observe(state);
   try{
    if(q.kind==='reserve'&&!availableReservationResources(q,state,observation,actor))return denied(q,'stock unavailable');
    reservationState([...events,{request:q,actor}],q.tick,a.scope);
   }catch(e){if(!(e instanceof RangeError))throw e;return denied(q,e.message);}
   if(this.#authorizeReservation===null||await this.#authorizeReservation({request:cp(q),actor,resources:q.kind==='reserve'?cp(observation.slots.filter(s=>q.resources.some(r=>r.slotId===s.slotId))):[]})!==true)return denied(q,'reservation unauthorized');
   const e={version:1,pin:this.#pin,request:q,actor,before:cp(a.checkpoint)},record={evidence:e,provenance:hash(e)};
   check(session.publicView().tick===q.tick,'barrier changed');
   const ok=await this.#authority.compareAndSwap(hash(a),{...cp(a),reservationEvents:[...cp(records),record]});check(typeof ok==='boolean','CAS result');
   return ok?{id:q.id,status:q.kind==='reserve'?'reserved':'released',provenance:record.provenance}:{id:q.id,status:'publication-conflict'};
  }finally{this.#busy=false;}
 }
 async history(){const {a}=await this.#read();return cp(a.records);}
 async inspect(){const {a}=await this.#read();return cp(a);}
 async commit(session,raw){
  check(!this.#busy,'reentrant admission');this.#busy=true;
  try{
   let q;try{q=request(raw);}catch(e){if(!(e instanceof FabricationBoundaryError))throw e;return denied(raw,e.message);}
   const v=session.publicView();if(v.tick!==q.tick||!v.individuals.some(a=>a.id===q.observer))return denied(q,'stale or absent observer');
   const {a,state}=await this.#read();if(a.scope!==q.scope)return denied(q,'scope mismatch');
   const old=a.records.find(r=>r.evidence.request.id===q.id);
   if(old)return eq(old.evidence.request,q)?this.#result(old):denied(q,'id conflict');
   if(state.revision!==q.expectedRevision)return {id:q.id,status:'revision-conflict',currentRevision:state.revision};
   const actor=await this.#bind(q.observer,q.tick,q.scope);if(!id(actor))return denied(q,'actor binding');
   if(!permitsPraxis((a.praxisEvents??[]).map(r=>r.evidence),a.records,q,actor))return denied(q,'inactive praxis or attempt/budget conflict');
   if(!continuation(q,actor,a.records))return denied(q,'invalid continuation');
   if(reservationConflict((a.reservationEvents??[]).map(r=>r.evidence),q,actor))return denied(q,'resource reserved by another observer');
   if(q.instrumentAdmission){
    const l=reservationState((a.reservationEvents??[]).map(r=>r.evidence),q.tick,q.scope).find(l=>l.id===q.instrumentAdmission.leaseId);
    if(!l||l.status!=='active'||l.actor!==actor||l.observer!==q.observer||!q.resources.every(r=>l.resources.some(s=>s.slotId===r.slotId&&s.massG===r.massG)))return denied(q,'active instrument reservation required');
   }
   const observation=this.#f.observe(state);
   try{authenticate(q,actor,state,observation);}catch(e){if(!(e instanceof FabricationBoundaryError))throw e;return denied(q,e.message);}
   let source=null;
   if(q.sourceProvenance!==null){
    if(this.#source===null)return denied(q,'source history unavailable');
    const history=await this.#source();check(Array.isArray(history?.records),'invalid source history');
    const r=history.records.find(x=>x.provenance===q.sourceProvenance);
    if(!r||r.feedback.observer!==q.observer||r.feedback.tick>q.tick)return denied(q,'unrelated source trial');source=r.provenance;
   }
   if(await this.#authorize({request:cp(q),actor,resources:cp(observation.slots.filter(x=>q.resources.some(y=>y.slotId===x.slotId))),source})!==true)return denied(q,'unauthorized or unobserved');
   let prepared=null,reason=null;
   try{prepared=this.#f.prepare(state,cp(q.plan));if(!instrumentWitness(q,prepared)){prepared=null;throw RangeError('instrument cut area or constitutive witness mismatch');}}catch(err){if(!(err instanceof RangeError))throw err;reason=String(err);}
   if(prepared)check(prepared.committed===false&&prepared.expectedRevision===state.revision&&prepared.finalRevision>state.revision,'native preparation');
   const e={version:1,pin:this.#pin,request:q,actor,before:cp(a.checkpoint),status:prepared?'committed':'refused',prepared,reason};
   const record={evidence:e,provenance:hash(e)};this.#validateRecord(record);
   const next={...cp(a),checkpoint:prepared?cp(prepared.checkpoint):cp(a.checkpoint),records:[...a.records,record]};
   check(session.publicView().tick===q.tick,'barrier changed');
   // The supplied authority is the single durable world store; compare-and-swap
   // publishes checkpoint and receipts together. No second inventory is held here.
   const ok=await this.#authority.compareAndSwap(hash(a),cp(next));check(typeof ok==='boolean','CAS result');
   if(!ok)return {id:q.id,status:'publication-conflict'};
   return this.#result(record);
  }finally{this.#busy=false;}
 }
 #result(r){const e=r.evidence;return {id:e.request.id,status:e.status,provenance:r.provenance,sourceProvenance:e.request.sourceProvenance,reason:e.reason,receipt:cp(e.prepared?.receipt??null),observation:cp(e.prepared?.observation??null),delta:cp(e.prepared?.delta??null)};}
}
export const nativeFabricationAuthorityDigest=hash;
