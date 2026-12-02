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
  const command={id:transactionId,kind:split?'split-anatomical-body':'merge-anatomical-bodies',expectedRevision,actor:actorId,bodyId,...(split?{newBodyId:other,axis:input.axis}:{otherBodyId:other}),seamJointId};
  const r=bridge.prepareWorld(worldId,copy(state),command,{includeContacts:false}),receipt=r.transition.receipt,result=receipt.result,after=pw.audit(r.state),next=h.observeMechanicalAnatomy(copy(r.state),actorId);
  req(r.transition.status==='committed'&&r.state.revision===expectedRevision+1&&receipt.id===transactionId&&receipt.kind===command.kind&&result.actorId===actorId&&result.bodyId===bodyId&&(split?result.newBodyId===other&&result.seamJointId===seamJointId:result.removedBodyId===other&&result.removedSeamJointId===seamJointId),'native topology receipt');
  for(const k of ['constituentG','workRemainingUJ','workSpentUJ','heatUJ','latentUJ','physicalTimeS'])req(eq(before[k],after[k]),'native conservation '+k);
  req(next.primaryBodyId===anatomy.primaryBodyId&&next.bodyIds.includes(other)===split&&next.bodyIds.length===anatomy.bodyIds.length+(split?1:-1)&&next.jointIds.includes(seamJointId)===split,'native anatomical coverage');
  req(result.workUJ===0&&result.physicalTimeDeltaS===0&&result.mechanicalEnergyChangeJ===0&&result.momentumDeltaKgMps?.every(x=>x===0)&&result.angularMomentumDeltaKgM2ps?.every(x=>x===0),'native balance witness');
  const delta=r.transition.delta;
  // Projection formats may differ; native observation and full projected
  // revision are authoritative, not inferred mesh transforms.
  req(r.observation.bodies.some(b=>b.id===other)===split&&r.transition.projection.revision===r.state.revision,'native body projection');
  return copy({version:1,status:'prepared-not-published',expectedRevision,command,state:r.state,receipt,observation:r.observation,projection:r.transition.projection,delta,anatomy:next});
 }
 return Object.freeze({version:1,prepareSplit:input=>prepare(input,true),prepareMerge:input=>prepare(input,false)});
}
