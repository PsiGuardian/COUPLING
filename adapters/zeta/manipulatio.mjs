// MANIPULATIO: persistent native grip constraints, never parented render transforms.
import {createHash} from 'node:crypto';
import {reservationState} from './reservatio.mjs';
const cp=structuredClone,check=(b,m)=>{if(!b)throw RangeError('MANIPULATIO: '+m);},nat=x=>Number.isSafeInteger(x)&&x>=0,id=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,47}$/.test(x),vec=x=>Array.isArray(x)&&x.length===3&&x.every(Number.isFinite),positive=x=>Number.isFinite(x)&&x>0;
const canon=x=>Array.isArray(x)?x.map(canon):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canon(x[k])])):x;
const hash=x=>createHash('sha256').update(JSON.stringify(canon(x))).digest('hex'),eq=(a,b)=>hash(a)===hash(b);
const fields=(x,k)=>x&&Object.keys(x).sort().join(',')===k.slice().sort().join(',');
export function manipulationRequest(q){
 const base=['id','kind','scope','observer','tick','expectedRevision','group','maxWorkUJ'];
 check(q&&id(q.id)&&id(q.scope)&&typeof q.observer==='string'&&/^.+:human:[1-9][0-9]*$/.test(q.observer)&&nat(q.tick)&&nat(q.expectedRevision)&&id(q.group)&&nat(q.maxWorkUJ),'identity');
 if(q.kind==='hold')check(fields(q,[...base,'leaseId','manipulatorBody','body','contactIndices','preloadN','maxForceN','maxTorqueNm','releaseDistanceM',...(q.coHoldWith!==undefined?['coHoldWith']:[]),...(q.regraspOf!==undefined?['regraspOf']:[])])&&(q.regraspOf===undefined||id(q.regraspOf)&&q.regraspOf!==q.group)&&(q.coHoldWith===undefined||id(q.coHoldWith)&&q.coHoldWith!==q.group)&&[q.leaseId,q.manipulatorBody,q.body].every(id)&&q.manipulatorBody!==q.body&&Array.isArray(q.contactIndices)&&q.contactIndices.length>=1&&q.contactIndices.length<=8&&q.contactIndices.every(nat)&&new Set(q.contactIndices).size===q.contactIndices.length&&[q.preloadN,q.maxForceN,q.maxTorqueNm,q.releaseDistanceM].every(positive)&&q.releaseDistanceM<=.1,'grip declaration');
 else if(q.kind==='move')check(fields(q,[...base,'durationS','substeps','iterations','forceN','torqueNm'])&&positive(q.durationS)&&q.durationS<=.1&&nat(q.substeps)&&q.substeps>=1&&q.substeps<=128&&nat(q.iterations)&&q.iterations>=1&&q.iterations<=64&&vec(q.forceN)&&vec(q.torqueNm),'motion declaration');
 else check(q.kind==='release'&&fields(q,base)&&q.maxWorkUJ===0,'release declaration');
 return cp(q);
}
function owner(q,actor,records){
 const root=records.find(r=>r.evidence.request.group===q.group&&r.evidence.request.kind==='hold')?.evidence;
 if(q.kind==='hold'){check(!root,'group already used');return q;}
 check(root&&root.actor===actor&&root.request.observer===q.observer&&root.request.scope===q.scope&&root.request.tick<q.tick&&!records.some(r=>r.evidence.request.group===q.group&&r.evidence.request.kind==='release'),'group ownership or terminal state');
 return root.request;
}
export function prepareManipulation(h,state,q,actor,records,reservations){
 const v=h.cinematicaPhysicalWorldPort,a=state.matter.actors.find(x=>x.id===actor),root=state.actorBindings.find(x=>x.actorId===actor)?.bodyId,owned=new Set([root,...state.actorSegments.filter(x=>x.actorId===actor).map(x=>x.bodyId)]),original=owner(q,actor,records);
 check(state.revision===q.expectedRevision&&a&&root&&owned.has(original.manipulatorBody)&&!owned.has(original.body)&&q.maxWorkUJ<=a.workUJ,'actor or revision');
 const grips=state.mechanics.grips.filter(g=>g.group===q.group),target=state.mechanics.bodies.find(b=>b.id===original.body);
 check(target&&grips.every(g=>g.a===original.manipulatorBody&&g.b===original.body),'native body or grip identity');
 if(q.kind!=='release'){
  const lease=reservationState(reservations,q.tick,q.scope).find(l=>l.id===original.leaseId),slot=h.fabricationPort.observe(state).slots.find(s=>s.slotId===original.body);
  check(lease?.status==='active'&&lease.actor===actor&&lease.observer===q.observer&&slot?.anatomicalOwnerActorId===null&&lease.resources.some(r=>r.slotId===original.body&&r.massG===slot.massG),'active material reservation');
 }
 let command;
 if(q.kind==='hold'){
  const existing=state.mechanics.grips.filter(g=>g.b===q.body&&g.status==='active');
  check(!grips.length,'group already present');
  if(q.regraspOf!==undefined){
   const old=records.find(r=>r.evidence.request.kind==='hold'&&r.evidence.request.group===q.regraspOf)?.evidence,gs=state.mechanics.grips.filter(g=>g.group===q.regraspOf);
   check(old&&old.actor===actor&&old.request.observer===q.observer&&old.request.scope===q.scope&&old.request.tick<q.tick&&old.request.expectedRevision<q.expectedRevision&&old.request.body===q.body&&old.request.manipulatorBody===q.manipulatorBody&&old.request.leaseId===q.leaseId&&gs.length>0&&gs.every(g=>g.a===q.manipulatorBody&&g.b===q.body&&g.status!=='active'),'regrasp requires previous inactive owned group');
  }
  if(q.coHoldWith===undefined)check(!existing.length,'object already held');
  else{
   const r=records.find(r=>r.evidence.request.kind==='hold'&&r.evidence.request.group===q.coHoldWith)?.evidence;
   check(r&&r.actor===actor&&r.request.observer===q.observer&&r.request.body===q.body&&r.request.leaseId===q.leaseId&&r.request.manipulatorBody!==q.manipulatorBody&&r.request.expectedRevision<q.expectedRevision&&existing.length>0&&existing.every(g=>g.group===q.coHoldWith&&g.a===r.request.manipulatorBody),'second grip must share owner, object and lease');
  }
  command={id:'mpl:'+q.id,kind:'funded-constrain',actor,body:q.body,manipulatorBody:q.manipulatorBody,group:q.group,constraintKind:'grip',contactIndices:cp(q.contactIndices),preloadN:q.preloadN,maxForceN:q.maxForceN,maxTorqueNm:q.maxTorqueNm,releaseDistanceM:q.releaseDistanceM};
 }else if(q.kind==='move'){
  check(grips.length>0&&grips.every(g=>g.status==='active')&&!state.locomotion?.some(x=>x.actorId===actor)&&Math.hypot(...q.forceN)<=a.forceN&&Math.hypot(...q.torqueNm)<=a.torqueNm,'active grip or motor capacity');
  command={id:'mpl:'+q.id,kind:'advance',durationS:q.durationS,substeps:q.substeps,iterations:q.iterations,skinM:.001,wrenches:[{actor,forceN:cp(q.forceN),torqueNm:cp(q.torqueNm)}]};
 }else{check(grips.length>0,'missing native grip');command={id:'mpl:'+q.id,kind:'release-constraint',actor,group:q.group};}
 // Native step on detached copy; only publish after all budget/conservation checks.
 const before=v.audit(state),out=v.step(v.restore(v.checkpoint(state)),{...command,expectedRevision:q.expectedRevision}),end=out.state,after=v.audit(end),workUJ=before.workRemainingUJ-after.workRemainingUJ;
 check(end.revision===state.revision+1&&nat(workUJ)&&workUJ<=q.maxWorkUJ&&eq(before.constituentG,after.constituentG),'physical budget or conservation');
 const gs=end.mechanics.grips.filter(g=>g.group===q.group),b=end.mechanics.bodies.find(b=>b.id===original.body);
 check(b&&gs.length>0&&gs.every(g=>g.a===original.manipulatorBody&&g.b===original.body),'native grip continuity');
 if(q.kind==='hold')check(gs.every(g=>g.status==='active'),'native grip not admitted');
 if(q.kind==='release')check(gs.every(g=>g.status==='released'),'native release not admitted');
 // A lost constraint during a move is a real outcome, not a rollback.
 const measurement={group:q.group,bodyId:original.body,manipulatorBody:original.manipulatorBody,beforeM:cp(target.positionM),afterM:cp(b.positionM),workUJ,durationS:q.kind==='move'?q.durationS:0,grips:gs.map(g=>({id:g.id,status:g.status,reason:g.reason??null})),nativeContactReports:cp(out.receipt.result.gripReports??[])};
 return {checkpoint:v.checkpoint(end),command:{...command,expectedRevision:q.expectedRevision},receipt:cp(out.receipt),measurement};
}
export function verifyManipulationHistory(h,pin,records,reservationEvents,state,scope){
 check(Array.isArray(records),'ledger');let revision=-1;const ids=new Set(),prior=[];
 for(const r of records){
  const e=r?.evidence;check(e?.version===1&&e.pin===pin&&hash(e)===r.provenance&&nat(e.reservationCursor)&&e.reservationCursor<=reservationEvents.length,'provenance');
  const q=manipulationRequest(e.request),before=h.cinematicaPhysicalWorldPort.restore(cp(e.before)),leases=reservationEvents.slice(0,e.reservationCursor).map(r=>r.evidence);
  check(q.scope===scope&&!ids.has(q.id)&&q.expectedRevision>=revision&&leases.every(l=>l.request.tick<=q.tick&&l.request.expectedRevision<=q.expectedRevision),'chronology');
  const p=prepareManipulation(h,before,q,e.actor,prior,leases);check(eq(p,e.result)&&q.expectedRevision<state.revision,'native replay');
  const j=state.journal.find(x=>x.id===p.command.id);check(j&&eq(j.receipt,p.receipt)&&eq(JSON.parse(j.command),p.command),'native receipt');
  prior.push(r);ids.add(q.id);revision=q.expectedRevision+1;
 }
 return true;
}
