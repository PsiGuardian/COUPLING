// MOTUS B: isolated preparation of a common biological/material/projection checkpoint.
// Publication/persistence is a separate host compare-and-swap operation.
import {CoupledPhysicalObservationWorld} from '../../src/physical-observation.mjs';
import {materialLocomotionBatch} from './motus.mjs';
import {directionalRequest,directionalFeedback} from './gubernatio.mjs';
import {advanceHM} from './subsistentia-hm.mjs';
import {validateAcquisitionLedger,stageAcquisitions} from './assimilation-ledger.mjs';
import {metabolicPacket,intakeWitness} from './metabolica-observation.mjs';
const check=b=>{if(!b)throw RangeError('MOTUS common checkpoint');};
const copy=structuredClone,eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const token=x=>typeof x==='string'&&x.length>0&&x.length<=256;
const vec=x=>Array.isArray(x)&&x.length===3&&x.every(Number.isFinite);
function restore(bundle,deps){
 check(bundle?.version===1&&[undefined,'hm-v1'].includes(bundle.navigationProfile)&&[undefined,'observe-v1'].includes(bundle.metabolicProfile)&&token(bundle.scope)&&vec(bundle.offsetM)&&Array.isArray(bundle.bindings)&&nat(bundle.tick)&&nat(bundle.revision)&&Array.isArray(bundle.lifecyclePending));
 check(typeof deps?.restoreZeta==='function'&&typeof deps?.biologicalProjection?.restore==='function'&&typeof deps?.physicalPort?.restore==='function'&&typeof deps.physicalPort.checkpoint==='function'&&deps.bridge?.observationVersion===5);
 const z=deps.restoreZeta(copy(bundle.zeta)),state=deps.physicalPort.restore(copy(bundle.physical)),bio=deps.biologicalProjection.restore(copy(bundle.biological)),v=z.representation(),l=z.locomotion();
 check(v.tick===bundle.tick&&state.version===5&&state.revision===bundle.revision&&l?.version===1&&l.tick===v.tick-1&&(v.tick===0?l.revision===-1:l.revision===state.revision&&l.scope===bundle.scope)&&bio.cursor===v.tick&&eq(bio.checkpoint().previousRepresentation,v));
 check(eq(z.checkpoint(),bundle.zeta)&&eq(deps.physicalPort.checkpoint(state),bundle.physical)&&eq(bio.checkpoint(),bundle.biological));
 const world=new CoupledPhysicalObservationWorld(deps.bridge,{scope:bundle.scope,state});
 check(eq(world.observe().projection,bundle.projection));
 if(bundle.acquisitionLedger!==undefined){check(z.capabilities?.().externalSubsistence==='acquisition-only-v1');validateAcquisitionLedger(bundle.acquisitionLedger,world,{scope:bundle.scope,tick:v.tick,bindings:bundle.bindings});}
 if(bundle.metabolicProfile){check(z.capabilities?.().externalSubsistence==='acquisition-only-v1'&&(v.tick===0||l.metabolic?.revision===bundle.revision));}
 const live=new Set(v.organisms.map(r=>r.id)),bound=new Set(bundle.bindings.map(b=>b.organismId));
 const pending=[...new Set([...live,...bound])].filter(id=>live.has(id)!==bound.has(id)).sort();
 check(eq(pending,bundle.lifecyclePending));
 return {z,world,bio,v,l};
}
export function captureMotus({zeta,world,biological,physicalPort,scope,offsetM,bindings,navigationProfile,acquisitionLedger,metabolicProfile}){
 const v=zeta.representation(),o=world.observe(),l=zeta.locomotion(),state=world.nativeState();
 check(token(scope)&&vec(offsetM)&&l?.version===1&&l.tick===v.tick-1&&state.version===5&&o.observation.revision===state.revision&&o.projection.scope===scope&&o.projection.revision===state.revision&&biological.cursor===v.tick&&eq(biological.checkpoint().previousRepresentation,v));
 check(v.tick===0?l.revision===-1:l.revision===state.revision&&l.scope===scope);
 const live=new Set(v.organisms.map(r=>r.id)),bound=new Set(bindings.map(b=>b.organismId));check(bound.size===bindings.length);
 const lifecyclePending=[...new Set([...live,...bound])].filter(id=>live.has(id)!==bound.has(id)).sort();
 check([undefined,'hm-v1'].includes(navigationProfile)&&[undefined,'observe-v1'].includes(metabolicProfile));
 if(metabolicProfile)check(zeta.capabilities?.().externalSubsistence==='acquisition-only-v1'&&(v.tick===0||l.metabolic?.revision===state.revision));
 if(acquisitionLedger!==undefined){check(zeta.capabilities?.().externalSubsistence==='acquisition-only-v1');validateAcquisitionLedger(acquisitionLedger,world,{scope,tick:v.tick,bindings});}
 return copy({version:1,...(metabolicProfile?{metabolicProfile}:{}),...(acquisitionLedger!==undefined?{acquisitionLedger}:{}),...(navigationProfile?{navigationProfile}:{}),scope,offsetM,bindings,tick:v.tick,revision:state.revision,lifecyclePending,zeta:zeta.checkpoint(),physical:physicalPort.checkpoint(state),biological:biological.checkpoint(),projection:o.projection});
}
export function validateMotusBundle(bundle,deps){restore(bundle,deps);return true;}
export function prepareMotusTick(bundle,deps,command=null,{acquisitions=[],intakes=[]}={}){
 const {z,world,bio,v,l}=restore(bundle,deps);
 check(bundle.lifecyclePending.length===0&&Array.isArray(acquisitions)&&(bundle.acquisitionLedger!==undefined||acquisitions.length===0));
 check(Array.isArray(intakes)&&intakes.length<=64&&(bundle.metabolicProfile==='observe-v1'||intakes.length===0));
 if(v.tick===0)check(acquisitions.length===0&&intakes.length===0);
 const previous=world.observe().observation;
 const byId=new Map(bundle.bindings.map(b=>[b.organismId,b]));
 const requests=l.intents.map(intent=>directionalRequest({intent,binding:byId.get(intent.organismId),observation:previous,scope:bundle.scope,offsetM:bundle.offsetM,calibrated:true,tick:v.tick}));
 let observation=previous,transition=null,hm=null;
 if(v.tick===0)check(command===null);
 else{
  check(command?.kind==='advance'&&command.expectedRevision===previous.revision);
  if(bundle.navigationProfile==='hm-v1'){hm=advanceHM(world,{representation:v,locomotion:l,bindings:bundle.bindings,scope:bundle.scope,offsetM:bundle.offsetM,command});transition=hm.transition;}
  else transition=world.step(copy(command));observation=transition.observation;
 }
 const data=hm?.data??materialLocomotionBatch({representation:v,locomotion:l,observation,bindings:bundle.bindings,scope:bundle.scope,offsetM:bundle.offsetM,calibrated:true,barrier:v.tick,...(transition?{previous,transition,command}:{})});
 const staged=bundle.acquisitionLedger===undefined?null:stageAcquisitions(world,bundle.acquisitionLedger,acquisitions,{scope:bundle.scope,tick:v.tick,bindings:bundle.bindings});
 const witnessed=[];
 if(bundle.metabolicProfile){
  const reserved=new Set((staged?.ledger.rows??[]).map(r=>r.to));
  for(const q of intakes){
   const binding=byId.get(q?.organismId),before=world.observe().observation,c=q?.command;
   check(binding&&q.attested===true&&q.scope===bundle.scope&&q.tick===v.tick&&c?.kind==='transfer-body-material'&&c.purpose==='intake'&&c.actor===binding.actorId&&c.expectedRevision===before.revision&&!reserved.has(c.from)&&!reserved.has(c.to));
   const out=world.step(copy(c));witnessed.push(intakeWitness({previous:before,transition:out,command:c,binding,scope:bundle.scope,tick:v.tick}));
  }
  const final=world.observe().observation;
  // Ensure material transfers did not change root positions already witnessed by MOTUS.
  for(const r of data.batch.rows){const body=final.bodies.find(b=>b.id===r.bodyId);check(body&&eq(body.positionM,observation.bodies.find(b=>b.id===r.bodyId)?.positionM));}
  const observations=bundle.bindings.filter(b=>final.actors.find(a=>a.id===b.actorId)?.metabolism).map(binding=>metabolicPacket({observation:final,binding,scope:bundle.scope,tick:v.tick,barrier:v.tick,attested:true}));
  data.batch.metabolicFeedback={version:1,observations,intakes:witnessed};
 }
 if(staged||bundle.metabolicProfile)data.batch.revision=world.observe().observation.revision;
 z.stepWithExternalLocomotion(data.batch);
 const next=z.representation();check(next.tick===v.tick+1);
 const lifecycle=z.biologicalEvents(v.tick),changes=z.biologicalChanges(v);
 const biological=bio.apply({view:next,lifecycle,changes});
 const checkpoint=captureMotus({zeta:z,world,biological:bio,physicalPort:deps.physicalPort,scope:bundle.scope,offsetM:bundle.offsetM,bindings:bundle.bindings,navigationProfile:bundle.navigationProfile,acquisitionLedger:staged?.ledger,metabolicProfile:bundle.metabolicProfile});
 const navigation=hm?.navigation??{requests,feedback:transition?requests.map(r=>directionalFeedback(r,previous,transition,command)):[]};
 return copy({expected:{tick:bundle.tick,revision:bundle.revision},checkpoint,biological,mechanical:data.mechanical,navigation,...(bundle.metabolicProfile?{metabolic:copy(z.locomotion().metabolic),intakes:witnessed}:{}),...(staged?{acquisitions:staged.acquisitions}:{}),receipt:transition?.receipt??null});
}
