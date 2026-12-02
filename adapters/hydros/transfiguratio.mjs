// Native topology gateway: no mass, pose or constraint synthesis in COUPLING.
import {connectPhysicalObservation} from './physical-observation.mjs';
const req=(x,m)=>{if(!x)throw RangeError('COUPLING TRANSFIGURATIO: '+m)};
const copy=structuredClone,eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),id=x=>typeof x==='string'&&x.length>0;
export function connectTransfiguratio(h,m){
 const pw=h?.cinematicaPhysicalWorldPort;
 req(pw?.version===5&&typeof pw.audit==='function'&&typeof h.observeMechanicalAnatomy==='function','native providers');
 const bridge=connectPhysicalObservation(h,m,{observationVersion:5});
 function prepare(input,split){
  const {worldId,state,expectedRevision,transactionId,actorId,bodyId,seamJointId}=input??{};
  req(state?.version===5&&Number.isSafeInteger(expectedRevision)&&expectedRevision===state.revision&&[worldId,transactionId,actorId,bodyId,seamJointId].every(id),'native transaction identity');
  const other=split?input.newBodyId:input.otherBodyId;
  req(id(other)&&other!==bodyId&&(!split||[0,1,2].includes(input.axis)),'topology declaration');
  const before=pw.audit(state),anatomy=h.observeMechanicalAnatomy(copy(state),actorId);
  req(anatomy.bodyIds.includes(bodyId)&&anatomy.bodyIds.includes(other)!==split,'topology ownership');
  const command={id:transactionId,kind:split?'split-anatomical-body':'merge-anatomical-bodies',expectedRevision,actor:actorId,bodyId,...(split?{newBodyId:other,axis:input.axis,...(input.vascularPartition!==undefined?{vascularPartition:copy(input.vascularPartition)}:{})}:{otherBodyId:other}),seamJointId};
  const r=bridge.prepareWorld(worldId,copy(state),command,{includeContacts:false}),receipt=r.transition.receipt,result=receipt.result,after=pw.audit(r.state),next=h.observeMechanicalAnatomy(copy(r.state),actorId);
  req(r.transition.status==='committed'&&r.state.revision===expectedRevision+1&&receipt.id===transactionId&&receipt.kind===command.kind&&result.actorId===actorId&&result.bodyId===bodyId&&(split?result.newBodyId===other&&result.seamJointId===seamJointId:result.removedBodyId===other&&result.removedSeamJointId===seamJointId),'native topology receipt');
  for(const k of ['constituentG','workRemainingUJ','workSpentUJ','heatUJ','latentUJ','physicalTimeS'])req(eq(before[k],after[k]),'native conservation '+k);
  req(next.primaryBodyId===anatomy.primaryBodyId&&next.bodyIds.includes(other)===split&&next.bodyIds.length===anatomy.bodyIds.length+(split?1:-1)&&next.jointIds.includes(seamJointId)===split,'native anatomical coverage');
  const vector=x=>Array.isArray(x)&&x.length===3&&x.every(Number.isFinite),closed=(before,after,delta)=>vector(before)&&vector(after)&&vector(delta)&&delta.every((v,i)=>Math.abs(v-(after[i]-before[i]))<=1e-12)&&Math.hypot(...delta)<=1e-10*Math.max(1,Math.hypot(...before));
  req(result.workUJ===0&&result.physicalTimeDeltaS===0&&Number.isFinite(result.mechanicalEnergyBeforeJ)&&Number.isFinite(result.mechanicalEnergyAfterJ)&&Math.abs(result.mechanicalEnergyChangeJ-(result.mechanicalEnergyAfterJ-result.mechanicalEnergyBeforeJ))<=1e-12&&Math.abs(result.mechanicalEnergyChangeJ)<=1e-10*Math.max(1,Math.abs(result.mechanicalEnergyBeforeJ))&&closed(result.momentumBeforeKgMps,result.momentumAfterKgMps,result.momentumDeltaKgMps)&&closed(result.angularMomentumBeforeKgM2ps,result.angularMomentumAfterKgM2ps,result.angularMomentumDeltaKgM2ps),'native balance witness');
  const requested=split?input.vascularPartition:state.vascularPartitions?.find(p=>p.bodyId===bodyId&&p.newBodyId===other),migration=result.vascularMigration;
  if(requested){
   req(h.vascularisPort?.version===1&&migration?.networkId===requested.networkId&&migration.kind===(split?'partition':'fusion'),'native vascular migration witness');
   const old=h.vascularisPort.observe(copy(state),requested.networkId),fresh=h.vascularisPort.observe(copy(r.state),requested.networkId);
   req(fresh.compartments.length===old.compartments.length+(split?1:-1)&&fresh.compartments.some(c=>c.bodyId===other)===split&&fresh.edges.length===old.edges.length+(split?1:-1)&&fresh.ledger.transportedG===old.ledger.transportedG&&fresh.ledger.handlingWorkUJ===old.ledger.handlingWorkUJ&&fresh.ledger.samples===old.ledger.samples,'vascular topology ledger');
   req(Number.isFinite(migration.storageBeforeJ)&&Number.isFinite(migration.storageAfterJ)&&Math.abs(migration.storageAfterJ-migration.storageBeforeJ)<=1e-10*Math.max(1,Math.abs(migration.storageBeforeJ))&&migration.pressureAfterPa.every(p=>Number.isFinite(p)&&Math.abs(p-migration.pressureBeforePa)<=1e-10*Math.max(1,Math.abs(p))),'vascular pressure/storage witness');
  }else req(migration===undefined,'undeclared vascular migration');
  const delta=r.transition.delta;
  // Projection formats may differ; native observation and full projected
  // revision are authoritative, not inferred mesh transforms.
  req(r.observation.bodies.some(b=>b.id===other)===split&&r.transition.projection.revision===r.state.revision,'native body projection');
  return copy({version:1,status:'prepared-not-published',expectedRevision,command,state:r.state,receipt,observation:r.observation,projection:r.transition.projection,delta,anatomy:next});
 }
 return Object.freeze({version:1,prepareSplit:input=>prepare(input,true),prepareMerge:input=>prepare(input,false)});
}
