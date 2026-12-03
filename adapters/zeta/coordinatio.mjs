// COORDINATIO: anatomical chain witnesses and persistent native grip observations.
import {reservationState} from './reservatio.mjs';
const cp=structuredClone,check=(b,m)=>{if(!b)throw RangeError('COORDINATIO: '+m);},id=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,47}$/.test(x);
export function validateHoldGroups(q){
 check(Array.isArray(q.holdGroups)&&q.holdGroups.length>=1&&q.holdGroups.length<=2&&q.holdGroups.every(id)&&new Set(q.holdGroups).size===q.holdGroups.length,'grip groups');
}
export function admitCoordination(h,state,q,actor,records,reservations){
 validateHoldGroups(q);
 const active=state.mechanics.grips.filter(g=>g.status==='active'),groups=[];
 for(const group of q.holdGroups){
  const r=records.find(r=>r.evidence.request.group===group&&r.evidence.request.kind==='hold')?.evidence,original=r?.request;
  check(r&&r.actor===actor&&original.observer===q.observer&&original.scope===q.scope&&original.tick<q.tick&&original.expectedRevision<q.expectedRevision&&!records.some(r=>r.evidence.request.group===group&&r.evidence.request.kind==='release'&&r.evidence.request.expectedRevision<q.expectedRevision),'prior native grip owner');
  const gs=state.mechanics.grips.filter(g=>g.group===group);
  check(gs.length>0&&gs.every(g=>g.status==='active'&&g.a===original.manipulatorBody&&g.b===original.body),'active native grip');
  const lease=reservationState(reservations,q.tick,q.scope).find(l=>l.id===original.leaseId),slot=h.fabricationPort.observe(state).slots.find(s=>s.slotId===original.body);
  check(lease?.status==='active'&&lease.actor===actor&&lease.observer===q.observer&&slot?.anatomicalOwnerActorId===null&&lease.resources.some(r=>r.slotId===original.body&&r.massG===slot.massG),'current reserved object');
  groups.push(original);
 }
 check(groups.every(g=>g.body===groups[0].body)&&new Set(groups.map(g=>g.manipulatorBody)).size===groups.length&&active.filter(g=>g.b===groups[0].body).every(g=>q.holdGroups.includes(g.group)),'one object and all active grips');
 return true;
}
export function anatomicalChains(state,q,actor,targets){
 validateHoldGroups(q);
 const root=state.actorBindings.find(x=>x.actorId===actor)?.bodyId,owned=new Set([root,...state.actorSegments.filter(x=>x.actorId===actor).map(x=>x.bodyId)]),selected=new Set(targets.map(t=>t.jointId));
 const joints=state.mechanics.joints.filter(j=>j.ownerBody===root&&owned.has(j.a)&&owned.has(j.b)&&j.broken!==true&&j.status!=='broken').sort((a,b)=>a.id.localeCompare(b.id));
 function path(hand){
  const queue=[{body:root,chain:[]}],seen=new Set([root]);for(let k=0;k<queue.length;k++){const x=queue[k];if(x.body===hand)return x.chain;for(const j of joints){const y=j.a===x.body?j.b:j.b===x.body?j.a:null;if(y&&!seen.has(y)){seen.add(y);queue.push({body:y,chain:[...x.chain,j.id]});}}}return null;
 }
 const groups=q.holdGroups.map(group=>{
  const gs=state.mechanics.grips.filter(g=>g.group===group),g=gs[0];
  check(g&&owned.has(g.a)&&!owned.has(g.b)&&gs.every(x=>x.a===g.a&&x.b===g.b&&x.status==='active'),'native grip chain');
  const chain=path(g.a);check(chain?.length&&chain.some(j=>selected.has(j)),'no selected motor in anatomical chain');
  return {group,bodyId:g.b,manipulatorBody:g.a,chain};
 });
 check([...selected].every(id=>groups.some(g=>g.chain.includes(id))),'selected motor outside grip chains');
 return groups;
}
export function coordinationMeasurement(state,end,groups,receipt,actor){
 const root=state.actorBindings.find(x=>x.actorId===actor)?.bodyId;
 const measurements=groups.map(g=>{
  const a=state.mechanics.bodies.find(b=>b.id===g.bodyId),b=end.mechanics.bodies.find(b=>b.id===g.bodyId),gs=end.mechanics.grips.filter(x=>x.group===g.group);
  check(a&&b&&gs.length>0&&gs.every(x=>x.a===g.manipulatorBody&&x.b===g.bodyId),'object or grip missing');
  return {...cp(g),beforeM:cp(a.positionM),afterM:cp(b.positionM),grips:gs.map(x=>({id:x.id,status:x.status,reason:x.reason??null}))};
 });
 const ids=new Set(measurements.flatMap(g=>g.grips.map(x=>x.id))),result=receipt.result;
 // Export only the corresponding constraint records and own motor receipts.
 const nativeContactReports=(result.gripReports??[]).map(r=>({outerSubstep:r.outerSubstep,constraints:(r.constraints??[]).map(c=>({substep:c.substep,grips:(c.grips??[]).filter(g=>ids.has(g.id??g.gripId)).map(g=>cp(g))}))}));
 const actuationReceipts=(result.actuationReceipts??[]).filter(r=>r.body===root).map(r=>cp(r));
 return {groups:measurements,nativeContactReports,actuationReceipts};
}
