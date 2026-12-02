// SUB-03/04: stage an exact native transfer, not ingestion or metabolic credit.
import {resourceProximity} from './gubernatio.mjs';
const check=b=>{if(!b)throw RangeError('SUBSISTENTIA resource boundary');};
const id=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,95}$/.test(x);
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const copy=structuredClone;
function slot(o,id){const a=o.slots.filter(s=>s.id===id);check(a.length===1);return a[0];}
function stock(s,ref,phase){const a=s.materialStocks.filter(x=>x.ref.id===ref.id&&x.ref.revision===ref.revision);check(a.length<=1);const g=a[0]?.[phase+'G']??0;check(nat(g));return g;}
function reach(a,s){return Math.hypot(...a.positionM.map((x,i)=>x-s.positionM[i]))<=a.reachM;}
export function prepareResourceAcquisition(world,{scope,tick,revision,operationId,binding,site,association,grams,attested}){
 // Only use an isolated candidate under a trusted host barrier. An error
 // after native execution requires discarding that candidate, not reusing it.
 check(id(scope)&&nat(tick)&&nat(revision)&&id(operationId)&&nat(grams)&&grams>0&&attested===true&&association?.organismId===binding?.organismId&&association?.tick===tick&&id(association.destinationSlotId)&&association.slotId!==association.destinationSlotId&&id(association.materialRef?.id)&&nat(association.materialRef?.revision)&&association.materialRef.revision>0&&association.phase===(site?.kind==='water'?'liquid':'solid'));
 const before=world.observe(),o=before.observation,state=world.nativeState();
 check(before.projection.scope===scope&&before.projection.revision===revision&&state.revision===revision&&o.revision===revision&&state.version===5);
 const candidate=resourceProximity({observation:o,binding,site,association,scope,revision});
 check(candidate.status==='within-reach-candidate');
 const source=slot(o,association.slotId),destination=slot(o,association.destinationSlotId),actor=o.actors.find(a=>a.id===binding.actorId),ref=association.materialRef,phase=association.phase;
 check(actor&&destination.kind==='vessel'&&source.kind!=='gas'&&reach(actor,destination)&&!o.bodies.some(b=>[source.id,destination.id].includes(b.materialSlotId)));
 const indexes=state.matter.materials.map((m,i)=>({m,i})).filter(({m})=>m.ref.id===ref.id&&m.ref.revision===ref.revision);
 check(indexes.length===1&&stock(source,ref,phase)>=grams);
 const operation={kind:'transfer',actor:actor.id,from:source.id,to:destination.id,constituent:indexes[0].i,phase,grams};
 const command={id:operationId,kind:'matter',expectedRevision:revision,operation};
 const out=world.step(command),after=out.observation,r=out.receipt?.result;
 check(out.status==='committed'&&out.receipt.id===operationId&&out.receipt.kind==='matter'&&out.receipt.revision===revision+1&&after.revision===revision+1&&out.projection.scope===scope&&out.projection.revision===after.revision&&r?.id===operationId&&r.kind==='transfer'&&r.from===source.id&&r.to===destination.id&&r.grams===grams&&nat(r.workUJ)&&after.physicalTimeS===o.physicalTimeS);
 const aa=after.actors.find(a=>a.id===actor.id);
 check(aa?.mechanicalBodyId===binding.bodyId&&nat(aa.workRemainingUJ)&&actor.workRemainingUJ-aa.workRemainingUJ===r.workUJ&&eq(after.balances.constituents,o.balances.constituents));
 check(stock(slot(after,source.id),ref,phase)===stock(source,ref,phase)-grams&&stock(slot(after,destination.id),ref,phase)===stock(destination,ref,phase)+grams);
 return copy({version:1,scope,tick,organismId:binding.organismId,actorId:actor.id,siteId:site.id,kind:site.kind,from:source.id,to:destination.id,materialRef:ref,phase,grams,workUJ:r.workUJ,fromRevision:revision,revision:after.revision,nativeReceiptId:operationId,status:'acquired',ingestionConfirmed:false,biologicalCreditAuthorized:false,command,receipt:out.receipt});
}
