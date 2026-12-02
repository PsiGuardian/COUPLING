// Host-side physical pulse gateway. No normalized game E -> SI conversion.
const req=(x,m)=>{if(!x)throw RangeError('COUPLING PERTURBATIO: '+m)};
const copy=structuredClone,nat=x=>Number.isSafeInteger(x)&&x>=0;
const equal=(a,b)=>a===b||!!a&&!!b&&typeof a==='object'&&typeof b==='object'&&Array.isArray(a)===Array.isArray(b)&&Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>Object.hasOwn(b,k)&&equal(a[k],b[k]));
export function bindPhysicalPsiWorld(hydros,world,{authorize}={}){
 const native=hydros?.perturbatioPort,p=hydros?.cinematicaPhysicalWorldPort;
 req(native?.version===1&&typeof native.observe==='function'&&typeof p?.step==='function'&&typeof world?.nativeState==='function'&&typeof world?.step==='function'&&typeof authorize==='function','native world and explicit host authorization required');
 function snapshot(s){
  const o=native.observe(copy(s));req(o?.version===1&&o.physicalTimeS===s.mechanics.timeS&&nat(o.externalRemainingUJ)&&nat(o.externalSpentUJ),'native observation');return copy({...o,revision:s.revision});
 }
 function observe(){return snapshot(world.nativeState());}
 function emit(input){
  req(input&&Object.keys(input).every(k=>['transactionId','expectedRevision','originM','radiusM','amplitudePPM','durationMs'].includes(k))&&typeof input.transactionId==='string'&&input.transactionId.length>0&&nat(input.expectedRevision)&&Array.isArray(input.originM)&&input.originM.length===3&&input.originM.every(Number.isFinite)&&Number.isFinite(input.radiusM)&&input.radiusM>0&&nat(input.amplitudePPM)&&input.amplitudePPM>0&&input.amplitudePPM<=1000000&&nat(input.durationMs)&&input.durationMs>0,'explicit physical pulse request');
  const s=world.nativeState(),before=snapshot(s);
  req(authorize(copy(input),copy(before))===true,'host denied intervention');
  // Preflight on a clone. Only world.step publishes; its revision check
  // rejects stale requests. Original id and field ordering support retry.
  const command={id:input.transactionId,kind:'emit-psi-pulse',expectedRevision:input.expectedRevision,originM:copy(input.originM),radiusM:input.radiusM,amplitudePPM:input.amplitudePPM,durationMs:input.durationMs};
  const r=p.step(copy(s),copy(command)),q=r.receipt?.result,pulse=q?.pulse;
  req(r.receipt?.id===command.id&&r.receipt.kind===command.kind&&r.receipt.revision===command.expectedRevision+1&&pulse?.id===command.id&&equal(pulse.originM,command.originM)&&pulse.radiusM===command.radiusM&&pulse.amplitudePPM===command.amplitudePPM&&pulse.durationMs===command.durationMs&&nat(pulse.workUJ)&&pulse.workUJ>0&&q.mechanicalEnergyImportedJ===0,'native pulse receipt');
  const after=snapshot(r.state);
  if(r.retry)req(equal(r.state,s),'native retry state');
  else req(s.revision===command.expectedRevision&&r.state.revision===s.revision+1&&before.externalRemainingUJ-after.externalRemainingUJ===pulse.workUJ&&after.externalSpentUJ-before.externalSpentUJ===pulse.workUJ&&after.externalRemainingUJ===q.externalRemainingUJ&&after.externalSpentUJ===q.externalSpentUJ&&after.physicalTimeS===before.physicalTimeS&&equal(r.state.matter,s.matter)&&equal(r.state.mechanics.bodies,s.mechanics.bodies),'native external accounting');
  const committed=world.step(command);
  return copy({status:committed.status,receipt:committed.receipt,observation:observe()});
 }
 return Object.freeze({version:1,observe,emit});
}
