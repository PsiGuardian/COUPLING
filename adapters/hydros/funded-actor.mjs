// ONT-C02: funded actor registration, optionally with native anatomy. Staging only.
import {connectPhysicalObservation} from './physical-observation.mjs';
import {connectMechanicalAnatomy} from './mechanical-anatomy.mjs';
const check=(x,m)=>{if(!x)throw Error('ONT-C02: '+m);};
const copy=structuredClone,eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),nat=x=>Number.isSafeInteger(x)&&x>=0;
const fields=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const ledger=x=>({initialWorkUJ:x.initialWorkUJ,workUJ:x.workUJ,spentUJ:x.spentUJ});
export function connectFundedActorCreation(h,m){
 const matter=h?.spatialMatterPort,pw=h?.cinematicaPhysicalWorldPort;
 check(matter?.version===1&&typeof matter.observe==='function'&&pw?.version===5&&typeof pw.audit==='function'&&typeof m?.proposeAnatomyAdmission==='function','native providers');
 const bridge=connectPhysicalObservation(h,m,{observationVersion:5}),hc=connectMechanicalAnatomy(h,m);
 return Object.freeze({version:1,prepare({worldId,state,expectedRevision,transactionId,newActor,funding,reference=null,representation=null}={}){
  check(state?.version===5&&nat(expectedRevision)&&state.revision===expectedRevision,'revision');
  check(typeof transactionId==='string'&&transactionId.length>0,'transaction ID');
  check(fields(newActor,['id','positionSlotId','reachM','forceN','gripN','gripFriction','torqueNm']),'new actor declaration');
  check(fields(funding,['fromActorId','workUJ'])&&typeof funding.fromActorId==='string'&&nat(funding.workUJ),'explicit funding');
  const snapshot=copy(state),donor=snapshot.matter.actors.find(x=>x.id===funding.fromActorId);
  check(donor&&!snapshot.matter.actors.some(x=>x.id===newActor.id)&&donor.workUJ>=funding.workUJ,'identity or insufficient funding');
  function witness(stockId,volume=null){
   const stock=snapshot.matter.slots.find(s=>s.id===stockId);
   check(stock&&stock.kind==='bulk'&&stock.porosity===0&&stock.grams.every(g=>g[1]===0&&g[2]===0)&&!snapshot.mappedIds.includes(stock.id),'unmapped solid stock');
   const p=matter.observe(snapshot.matter,stock.id);
   check(nat(p.massG)&&p.massG>0&&Number.isFinite(p.solidM3)&&p.solidM3>0&&(volume===null||Math.abs(p.solidM3-volume)<=1e-8*Math.max(p.solidM3,volume)),'native stock volume mismatch');
   return {stockId,massG:p.massG,positionM:copy(stock.positionM),solidVolumeM3:p.solidM3};
  }
  const anchor=witness(newActor.positionSlotId),proposal=reference===null?null:m.proposeAnatomyAdmission(copy(reference));
  check(proposal===null||proposal.actorId===newActor.id&&proposal.primaryBodyId===newActor.positionSlotId,'anatomy actor/anchor mismatch');
  const witnessed=proposal===null?[]:proposal.segments.map(x=>witness(x.stockId,x.solidVolumeM3));
  const command={id:transactionId,kind:'create-actor',expectedRevision,newActor:copy(newActor),funding:copy(funding),...(proposal===null?{}:{anatomy:{primaryBodyId:proposal.primaryBodyId,segments:proposal.segments.map(x=>x.segment),joints:proposal.joints}})};
  check(JSON.stringify(command).length<=8192,'native command size');
  const before=pw.audit(snapshot),n=bridge.prepareWorld(worldId,snapshot,command,{includeContacts:false}),after=pw.audit(n.state);
  check(n.transition.status==='committed'&&n.state.revision===expectedRevision+1,'native creation receipt');
  for(const k of ['constituentG','workRemainingUJ','workSpentUJ','heatUJ','latentUJ','physicalTimeS'])check(eq(before[k],after[k]),'ledger '+k);
  check(eq(snapshot.matter.slots,n.state.matter.slots)&&snapshot.mechanics.timeS===n.state.mechanics.timeS,'stock or clock changed');
  const d={initialWorkUJ:donor.initialWorkUJ-funding.workUJ,workUJ:donor.workUJ-funding.workUJ,spentUJ:donor.spentUJ},c={initialWorkUJ:funding.workUJ,workUJ:funding.workUJ,spentUJ:0};
  const recipient=n.state.matter.actors.find(x=>x.id===newActor.id),nextDonor=n.state.matter.actors.find(x=>x.id===donor.id),r=n.transition.receipt.result;
  check(recipient&&nextDonor&&eq(ledger(recipient),c)&&eq(ledger(nextDonor),d)&&eq(recipient.positionM,anchor.positionM),'native actor ledger or location');
  check(n.state.matter.actors.length===snapshot.matter.actors.length+1&&snapshot.matter.actors.filter(x=>x.id!==donor.id).every(x=>eq(x,n.state.matter.actors.find(y=>y.id===x.id))),'unrelated actor changed');
  check(r.contractVersion===1&&r.actorId===recipient.id&&r.positionSlotId===anchor.stockId&&r.mechanicallyBound===(proposal!==null)&&r.funding.fromActorId===donor.id&&r.funding.toActorId===recipient.id&&r.funding.transferredUJ===funding.workUJ&&eq(r.funding.donorBefore,ledger(donor))&&eq(r.funding.donorAfter,d)&&eq(r.funding.recipient,c),'native funding receipt mismatch');
  const bindings=proposal===null?[]:proposal.segments.map(x=>({regionId:x.regionId,attachmentId:x.attachmentId,bodyId:x.stockId}));
  let anatomy=null;
  if(proposal===null){check(r.anatomy===null&&eq(snapshot.mechanics.bodies,n.state.mechanics.bodies)&&eq(snapshot.mechanics.joints,n.state.mechanics.joints)&&!n.state.actorBindings.some(x=>x.actorId===recipient.id),'unbound creation changed geometry');}
  else{
   anatomy=hc.observe({worldId,state:n.state,actorId:recipient.id,expectedRevision:n.state.revision,representation,bindings:representation===null?[]:bindings});
   check(anatomy.bodies.length===witnessed.length&&anatomy.joints.length===proposal.joints.length,'admitted coverage');
   for(const x of witnessed){const b=anatomy.bodies.find(b=>b.id===x.stockId);check(b&&b.massKg===x.massG/1000&&eq(b.native.positionM,x.positionM),'native admitted stock witness');}
  }
  for(const actor of [nextDonor,recipient]){
   const b=n.state.actorBindings.find(x=>x.actorId===actor.id);
   if(b){const actuator=n.state.mechanics.actuators.find(x=>x.body===b.bodyId);check(actuator&&actuator.initialUJ===actor.initialWorkUJ&&actuator.remainingUJ===actor.workUJ&&actuator.spentUJ===actor.spentUJ,'native actuator ledger');}
  }
  return copy({version:1,status:'prepared-not-published',expectedRevision,command,proposal,witnessed,bindings,state:n.state,receipt:n.transition.receipt,observation:n.observation,anatomy});
 }});
}
