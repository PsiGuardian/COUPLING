// REALISATIO: read only verified authority, project current world, deliver private feedback.
const check=(b,m)=>{if(!b)throw Error('REALISATIO: '+m);};
const cp=structuredClone;
function feedback(e,provenance){
 const q=e.request,p=e.prepared,i=q.instrumentAdmission;
 const cut=i&&p?p.receipt.stages[1].receipt.result:null;
 return {contract:'FABRICATIO-physical-observation-v1',id:q.id,observer:q.observer,scope:q.scope,transactionTick:q.tick,provenance,sourceProvenance:q.sourceProvenance,baseRevision:q.expectedRevision,finalRevision:p?.finalRevision??q.expectedRevision,status:e.status,workUJ:p?.receipt.workUJ??0,reason:e.reason,operations:q.plan.stages.map(s=>s.command.kind),resources:cp(q.resources),changes:(p?.delta??[]).map(d=>({slotId:d.slotId,beforeMassG:d.before?.massG??null,afterMassG:d.after?.massG??null})),...(i?{instrument:{hypothesisDigest:i.hypothesisDigest,sourceEvidence:i.sourceEvidence,accessEvidence:cp(i.accessEvidence),leaseId:i.leaseId,instrumentBodyId:i.instrumentBodyId,targetBodyId:i.targetBodyId,newBodyId:i.newBodyId,constitutive:cp(cut?.constitutive??null),fragments:(cut?.fragments??[]).map(f=>({bodyId:f.bodyId,massKg:f.massKg}))}}:{})};
}
export class Realisatio{
 #tx;#h;#p;#local;
 constructor({transactions,hydros,projectPhysicalWorld,observeLocally}){
  check(typeof transactions?.inspect==='function'&&hydros?.physicalObservationPortV5?.version===5&&hydros?.fabricationPort?.version===1&&typeof projectPhysicalWorld==='function'&&typeof observeLocally==='function','provider boundary');
  this.#tx=transactions;this.#h=hydros;this.#p=projectPhysicalWorld;this.#local=observeLocally;
 }
 usesTransactions(tx){return tx===this.#tx;}
 async project(){
  const a=await this.#tx.inspect(),s=this.#h.cinematicaPhysicalWorldPort.restore(a.checkpoint),o=this.#h.physicalObservationPortV5.world(s,{includeContacts:false}),inventory=this.#h.fabricationPort.observe(s),projection=this.#p(a.scope,cp(o));
  check(projection.scope===a.scope&&projection.revision===s.revision&&projection.observationSchemaVersion===5&&projection.physicalAuthority==='HYDROS'&&inventory.revision===s.revision,'projection revision');
  const bodies=new Map(projection.bodies.map(b=>[b.native.id,b])),links=new Set(projection.links.map(l=>l.native.id)),joints=new Set(projection.joints.map(j=>j.native.id));
  const assemblies=inventory.assemblies.map(g=>{check(g.bodyIds.every(id=>bodies.has(id))&&g.connectionIds.every(id=>links.has(id)||joints.has(id)),'assembly correspondence');return {...cp(g),bodyKeys:g.bodyIds.map(id=>bodies.get(id).key)};});
  return {scope:a.scope,revision:s.revision,projection,fabricationAssemblies:assemblies};
 }
 async deliver(session,id){
  const a=await this.#tx.inspect(),r=a.records.find(r=>r.evidence.request.id===id);
  if(!r)return {id,status:'not-found'};
  const f=feedback(r.evidence,r.provenance),v=session.publicView();
  if(v.tick<f.transactionTick||!v.individuals.some(a=>a.id===f.observer))return {id,status:'observer-unavailable'};
  // Explicit local attestation on the current barrier, including recovery.
  // Never publish the complete world or history to an organism.
  if(await this.#local({observer:f.observer,tick:v.tick,feedback:cp(f)})!==true)return {id,status:'not-observed'};
  check(session.publicView().tick===v.tick&&typeof session.recordPhysicalFabrication==='function','feedback barrier');
  const ack=session.recordPhysicalFabrication(f.observer,cp(f));check(ack?.id===id&&ack.status==='recorded','learning acknowledgment');
  return {id,status:'recorded',provenance:f.provenance};
 }
}
