// ONT-C01 only: prepare a native transaction, never synthesize stock or publish a state.
import {connectPhysicalObservation} from './physical-observation.mjs';
import {connectMechanicalAnatomy} from './mechanical-anatomy.mjs';
const check=(x,m)=>{if(!x)throw Error('ONTOGENESIS COUPLING: '+m);};
const copy=structuredClone,eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),nat=x=>Number.isSafeInteger(x)&&x>=0;
const close=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&a>0&&b>0&&Math.abs(a-b)<=1e-8*Math.max(a,b);
export function connectAnatomyAdmission(h,m){
 const matter=h?.spatialMatterPort,pw=h?.cinematicaPhysicalWorldPort;
 check(matter?.version===1&&typeof matter.observe==='function'&&pw?.version===5&&typeof pw.audit==='function'&&typeof m?.proposeAnatomyAdmission==='function','native providers');
 const bridge=connectPhysicalObservation(h,m,{observationVersion:5}),hc=connectMechanicalAnatomy(h,m);
 return Object.freeze({version:1,prepare({worldId,state,expectedRevision,transactionId,reference,representation=null}={}){
  check(state?.version===5&&nat(expectedRevision)&&state.revision===expectedRevision,'revision');
  check(typeof transactionId==='string'&&transactionId.length>0,'transaction ID');
  const snapshot=copy(state),proposal=m.proposeAnatomyAdmission(copy(reference));
  const actor=snapshot.matter.actors.find(x=>x.id===proposal.actorId);
  check(actor&&!snapshot.actorBindings.some(x=>x.actorId===actor.id),'existing unbound actor required');
  const witnessed=proposal.segments.map(x=>{
   const stock=snapshot.matter.slots.find(s=>s.id===x.stockId);
   check(stock&&stock.kind==='bulk'&&stock.porosity===0&&stock.grams.every(g=>g[1]===0&&g[2]===0)&&!snapshot.mappedIds.includes(stock.id),'unmapped solid stock');
   const observed=matter.observe(snapshot.matter,stock.id);
   check(close(observed.solidM3,x.solidVolumeM3)&&nat(observed.massG)&&observed.massG>0,'native stock volume mismatch');
   return {stockId:stock.id,massG:observed.massG,positionM:copy(stock.positionM),solidVolumeM3:observed.solidM3};
  });
  const command={id:transactionId,kind:'admit-anatomy',expectedRevision,actor:proposal.actorId,primaryBodyId:proposal.primaryBodyId,segments:proposal.segments.map(x=>x.segment),joints:proposal.joints};
  check(JSON.stringify(command).length<=8192,'native command size');
  const before=pw.audit(snapshot),n=bridge.prepareWorld(worldId,snapshot,command,{includeContacts:false}),after=pw.audit(n.state);
  check(n.transition.status==='committed'&&n.state.revision===expectedRevision+1,'native admission receipt');
  for(const k of ['constituentG','workRemainingUJ','workSpentUJ','heatUJ','latentUJ','physicalTimeS'])check(eq(before[k],after[k]),'ledger '+k);
  check(eq(snapshot.matter,n.state.matter)&&snapshot.mechanics.timeS===n.state.mechanics.timeS,'matter or time changed');
  const bindings=proposal.segments.map(x=>({regionId:x.regionId,attachmentId:x.attachmentId,bodyId:x.stockId}));
  const anatomy=hc.observe({worldId,state:n.state,actorId:actor.id,expectedRevision:n.state.revision,representation,bindings:representation===null?[]:bindings});
  check(anatomy.bodies.length===witnessed.length&&anatomy.joints.length===proposal.joints.length,'admitted coverage');
  for(const x of witnessed){const b=anatomy.bodies.find(b=>b.id===x.stockId);check(b&&b.massKg===x.massG/1000&&eq(b.native.positionM,x.positionM),'native admitted stock witness');}
  return copy({version:1,status:'prepared-not-published',expectedRevision,command,proposal,witnessed,bindings,state:n.state,receipt:n.transition.receipt,observation:n.observation,anatomy});
 }});
}
