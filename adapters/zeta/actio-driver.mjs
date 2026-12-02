// ACTIO orchestration for native material.transfer and material.bond. No physical or cognitive solver.
import {dispatchAgency} from './material-agency.mjs';
const check=b=>{if(!b)throw Error('ACTIO native dispatch binding');};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function active(transport,session,id,observer){
 const tick=session.publicView().tick,cp=transport.checkpoint();
 const e=cp.rows.find(r=>r.offer.id===id);
 return cp.lastRound===tick&&e?.status==='active'&&[e.offer.requester,e.offer.recipient].includes(observer)?e.offer:null;
}
// One actor is still free to decline, suspend or defer. The generic agenda must
// not be run for participants of this opt-in driver while their offer is active.
export function prepareActio(runtime,session,transport,id,observer,readLocal){
 return runtime.advance(()=>{
  const o=active(transport,session,id,observer);if(!o)return {status:'inactive'};
  return session.actioContribution(observer,o,readLocal({observer,tick:session.publicView().tick})??[]);
 });
}
export function dispatchActio(runtime,session,transport,offer,observer,{readLocal,bind,measure}){
 check([readLocal,bind,measure].every(x=>typeof x==='function')&&[offer.requester,offer.recipient].includes(observer));
 const a=observer===offer.requester?offer.first:offer.second;
 return dispatchAgency(runtime,session,offer.objective,observer,p=>{
  const o=active(transport,session,offer.id,observer);if(!o||!same(o,offer)||!same(p.action,a)||!['g','link'].includes(a.unit))return null;
  const r=session.actioContribution(observer,o,readLocal({observer,tick:p.tick})??[]);
  if(r.status!=='pending'||!same(r.intent,p)||r.vitalPriority)return null;
  const i=bind(structuredClone(p),structuredClone(o));if(i===null)return null;
  const op=i.parameters?.operation;
  check(i.tick===p.tick&&i.actor?.key===observer&&i.target?.key===a.from&&i.capability?.unit===a.unit);
  if(a.unit==='g')check(i.target.kind==='slot'&&i.capability.capability==='material.transfer'&&op?.kind===a.operation&&op.from===a.from&&op.to===a.to&&op.grams===a.amount);
  else{
   const b=r.structural,q=i.parameters;
   check(a.operation==='bond'&&a.amount===1&&b&&i.target.kind==='body'&&i.capability.capability==='material.bond'&&q?.otherBody===a.to&&q.materialSlot===b.materialSlot&&q.areaM2===b.areaM2&&q.thicknessM===b.thicknessM&&typeof q.linkId==='string'&&q.linkId.length>0);
  }
  const event=session.captureMaterialObservation(observer,o.objective,p.sequence,'action',x=>{
   const signals=measure(x);if(signals===null)return null;check(Array.isArray(signals)&&signals.length<=16);
   const stock=signals.find(s=>s.name===o.objective.metric&&s.unit===o.objective.unit),amount=signals.find(s=>s.name==='amount'&&s.unit===a.unit);
   return stock&&Number.isFinite(stock.value)&&Number.isFinite(stock.sigma)&&stock.sigma>=0&&amount?.sigma===0&&amount.value===a.amount?signals:null;
  });
  return event?i:null;
 });
}
