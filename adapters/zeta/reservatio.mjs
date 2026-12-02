// RESERVATIO: exclusive orchestration leases, NOT a new HYDROS stock or native grip.
const check=(x,m)=>{if(!x)throw RangeError('RESERVATIO: '+m);};
const cp=structuredClone,nat=x=>Number.isSafeInteger(x)&&x>=0,id=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,95}$/.test(x),observer=x=>typeof x==='string'&&/^.+:human:[1-9][0-9]*$/.test(x);
const order=(a,b)=>a<b?-1:a>b?1:0;
export const MAX_RESERVATION_TICKS=64;
export function reservationRequest(q){
 check(q&&id(q.id)&&id(q.scope)&&observer(q.observer)&&nat(q.tick)&&nat(q.expectedRevision),'request identity');
 if(q.kind==='reserve'){
  check(Object.keys(q).sort().join(',')==='expectedRevision,expiresTick,id,kind,observer,resources,scope,tick'&&nat(q.expiresTick)&&q.expiresTick>q.tick&&q.expiresTick-q.tick<=MAX_RESERVATION_TICKS,'lease window');
  check(Array.isArray(q.resources)&&q.resources.length>=1&&q.resources.length<=128&&q.resources.every(r=>id(r?.slotId)&&nat(r.massG)&&r.massG>0&&Object.keys(r).sort().join(',')==='massG,slotId')&&new Set(q.resources.map(r=>r.slotId)).size===q.resources.length,'resource claims');
  return {...cp(q),resources:cp(q.resources).sort((a,b)=>order(a.slotId,b.slotId))};
 }
 check(q.kind==='release'&&Object.keys(q).sort().join(',')==='expectedRevision,id,kind,leaseId,observer,scope,tick'&&id(q.leaseId),'release declaration');return cp(q);
}
export function availableReservationResources(q,state,observation,actor){
 check(state.revision===q.expectedRevision&&observation.revision===state.revision&&state.matter.actors.some(x=>x.id===actor),'revision or actor binding');
 const slots=new Map(observation.slots.map(x=>[x.slotId,x]));
 return q.resources.every(r=>{const s=slots.get(r.slotId);return s&&s.massG===r.massG&&s.representation!=='reserved-bond-deposit'&&s.anatomicalOwnerActorId===null&&s.heldBy.length===0;});
}
// Events are checked against an authority checkpoint at their original revision
// by the caller. Expiration uses simulation ticks, never wall time.
export function reservationState(events,tick,scope){
 check(Array.isArray(events)&&nat(tick)&&id(scope),'ledger');
 const leases=new Map(),ids=new Set();let last=-1,revision=-1;
 for(const e of events){
  const q=reservationRequest(e?.request);
  check(q.scope===scope&&q.tick>=last&&q.tick<=tick&&q.expectedRevision>=revision&&id(e.actor)&&!ids.has(q.id),'chronology or duplicate');
  ids.add(q.id);last=q.tick;revision=q.expectedRevision;
  if(q.kind==='reserve'){
   const active=[...leases.values()].filter(l=>l.releasedTick===null&&q.tick<l.expiresTick);
   check(!active.some(l=>l.resources.some(r=>q.resources.some(s=>s.slotId===r.slotId))),'overlapping leases');
   leases.set(q.id,{id:q.id,observer:q.observer,actor:e.actor,scope,createdTick:q.tick,expiresTick:q.expiresTick,resources:cp(q.resources),releasedTick:null});
  }else{
   const l=leases.get(q.leaseId);check(l&&l.observer===q.observer&&l.actor===e.actor&&l.releasedTick===null&&q.tick<l.expiresTick,'release owner or expiry');
   l.releasedTick=q.tick;
  }
 }
 return [...leases.values()].map(l=>({...l,status:l.releasedTick!==null?'released':tick>=l.expiresTick?'expired':'active'}));
}
export function reservationConflict(events,q,actor){
 return reservationState(events,q.tick,q.scope).some(l=>l.status==='active'&&(l.observer!==q.observer||l.actor!==actor)&&l.resources.some(r=>q.resources.some(s=>s.slotId===r.slotId)));
}
