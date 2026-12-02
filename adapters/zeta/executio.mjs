// EXECUTIO A: native INS-C24 composition, no physical solver or arbitrary command channel.
import {nativeFabricationAuthorityDigest as hash} from './native-fabrication-transaction.mjs';
const cp=structuredClone,eq=(a,b)=>hash(a)===hash(b),nat=x=>Number.isSafeInteger(x)&&x>=0,id=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,47}$/.test(x);
const check=(b,m)=>{if(!b)throw Error('EXECUTIO: '+m);};
const refused=(q,reason)=>({id:q?.id??null,status:'refused-admission',reason});
const fields=(x,k)=>x&&Object.keys(x).sort().join(',')===k.slice().sort().join(',');
export class InstrumentExecution{
 #tx;#h;#m;#pins;#bind;#read;#policy;
 constructor({transactions,hydros,morphos,pins,bindActor,readConfigurations,selectionPolicy}){
  check(typeof transactions?.inspect==='function'&&typeof transactions?.commit==='function'&&hydros?.cinematicaPhysicalWorldPort?.version===5&&hydros?.fabricationPort?.version===1&&hydros?.physicalObservationPortV5?.version===5&&typeof morphos?.describeInstrumentContacts==='function','native providers');
  check(pins&&Object.keys(pins).sort().join(',')==='hydros,morphos'&&Object.values(pins).every(x=>/^[a-f0-9]{40}$/.test(x))&&[bindActor,readConfigurations,selectionPolicy].every(f=>typeof f==='function'),'host boundary');
  this.#tx=transactions;this.#h=hydros;this.#m=morphos;this.#pins=cp(pins);this.#bind=bindActor;this.#read=readConfigurations;this.#policy=selectionPolicy;
 }
 usesTransactions(tx){return tx===this.#tx;}
 async execute(session,q){
  if(!fields(q,['id','scope','observer','tick','expectedRevision','leaseId','newBodyId','maxWorkUJ','hypothesisDigest',...(q?.praxis!==undefined?['praxis']:[])])||!id(q.id)||!id(q.leaseId)||!id(q.newBodyId)||!nat(q.tick)||!nat(q.expectedRevision)||!nat(q.maxWorkUJ)||typeof q.observer!=='string'||!/^.+:human:[1-9][0-9]*$/.test(q.observer)||!/^[a-f0-9]{64}$/.test(q.hypothesisDigest))return refused(q,'request');
  const v=session.publicView();if(v.tick!==q.tick||!v.individuals.some(x=>x.id===q.observer))return refused(q,'stale observer');
  const a=await this.#tx.inspect();if(a.scope!==q.scope)return refused(q,'scope');
  const previous=a.records.find(r=>r.evidence.request.id===q.id);
  if(previous){
   const old=previous.evidence.request,i=old.instrumentAdmission;
   if(!i||old.observer!==q.observer||old.tick!==q.tick||old.expectedRevision!==q.expectedRevision||i.leaseId!==q.leaseId||i.newBodyId!==q.newBodyId||i.hypothesisDigest!==q.hypothesisDigest||old.plan.budgets[0].maxWorkUJ!==q.maxWorkUJ||!eq(i.praxis??null,q.praxis??null))return refused(q,'id conflict');
   return this.#tx.commit(session,old);
  }
  const state=this.#h.cinematicaPhysicalWorldPort.restore(a.checkpoint);if(state.revision!==q.expectedRevision)return {id:q.id,status:'revision-conflict',currentRevision:state.revision};
  const actor=await this.#bind(q.observer,q.tick,q.scope);if(!id(actor))return refused(q,'actor binding');
  const configs=await this.#read({observer:q.observer,tick:q.tick,scope:q.scope,revision:state.revision});
  if(!Array.isArray(configs)||configs.length===0||configs.length>128)return refused(q,'local configuration unavailable');
  const policy=await this.#policy({observer:q.observer,tick:q.tick});if(!policy)return refused(q,'no voluntary selection');
  const selected=session.instrumentaProposal(q.observer,cp(configs),cp(policy));
  if(!selected||hash(selected)!==q.hypothesisDigest)return refused(q,'selection changed or absent');
  const tool=selected.instrumentBodyId,target=selected.targetBodyId,grip=selected.protocol.grip,cut=selected.protocol.cut;
  if(!id(tool)||!id(target)||new Set([tool,target,q.newBodyId]).size!==3||!fields(grip,['manipulatorBody','contactIndices','preloadN','maxForceN','maxTorqueNm','releaseDistanceM'])||!fields(cut,['normalXYZ','offsetM','partitionRatio','cutAreaM2','processZoneM']))return refused(q,'unsupported protocol');
  const inventory=this.#h.fabricationPort.observe(state),byId=new Map(inventory.slots.map(s=>[s.slotId,s]));
  const slots=[byId.get(tool),byId.get(target)];
  if(slots.some(s=>!s||s.body?.id!==s.slotId||s.massG<=0||s.anatomicalOwnerActorId!==null||s.heldBy.length!==0)||byId.has(q.newBodyId))return refused(q,'unavailable instrument or target');
  const contacts=this.#m.describeInstrumentContacts(q.scope,this.#h.physicalObservationPortV5.world(state,{includeContacts:true}),{actorId:actor,instrumentBodyId:tool,targetBodyId:target});
  if(!eq(contacts.geometry,selected.geometry)||selected.descriptor.providerDigest!==hash(this.#pins)||selected.descriptor.materialDigest!==hash(state.matter.materials)||!contacts.manipulatorContacts.some(c=>c.bodyId===grip.manipulatorBody&&c.points.length>0)||contacts.instrumentContacts.length===0)return refused(q,'configuration changed or contact unavailable');
  const group=q.id+'-grip',resources=slots.map(s=>({slotId:s.slotId,massG:s.massG}));
  const plan={version:1,id:q.id,expectedRevision:q.expectedRevision,maxDurationS:0,budgets:[{actorId:actor,maxWorkUJ:q.maxWorkUJ}],stages:[
   {command:{id:q.id+'-hold',kind:'funded-constrain',actor,body:tool,group,constraintKind:'grip',...cp(grip)},witnesses:[{kind:'grip-active',group}]},
   {command:{id:q.id+'-cut',kind:'cut-solid-body',actor,bodyId:target,newBodyId:q.newBodyId,cutMode:'convex-plane-v1',normalXYZ:cp(cut.normalXYZ),offsetM:cut.offsetM,partitionRatio:cp(cut.partitionRatio),toolBodyId:tool,gripGroup:group,constitutiveMode:'uniaxial-elastic-envelope-v1',processZoneM:cut.processZoneM},witnesses:[{kind:'body-present',bodyId:q.newBodyId}]},
   {command:{id:q.id+'-release',kind:'release-constraint',actor,group},witnesses:[{kind:'grip-released',group}]}]};
  const instrumentAdmission={leaseId:q.leaseId,hypothesisDigest:q.hypothesisDigest,sourceEvidence:selected.sourceEvidence,accessEvidence:cp(selected.accessEvidence),instrumentBodyId:tool,targetBodyId:target,newBodyId:q.newBodyId,declaredCutAreaM2:cut.cutAreaM2,...(q.praxis!==undefined?{praxis:cp(q.praxis)}:{})};
  return this.#tx.commit(session,{id:q.id,scope:q.scope,observer:q.observer,tick:q.tick,expectedRevision:q.expectedRevision,sourceProvenance:null,resources,plan,instrumentAdmission});
 }
}
