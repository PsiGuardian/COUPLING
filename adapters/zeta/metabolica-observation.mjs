// Trusted read-only METABOLICA packet and native intake witness. No stock writes.
const check=b=>{if(!b)throw RangeError('METABOLICA native witness');};
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const copy=structuredClone,eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const native=o=>o?.domain==='physical-world'&&o.schemaVersion===5&&o.sourceVersion===5&&nat(o.revision)&&Number.isFinite(o.physicalTimeS);
function actor(o,b){check(native(o));const a=o.actors.filter(a=>a.id===b.actorId);check(a.length===1&&a[0].mechanicalBodyId===b.bodyId&&a[0].metabolism?.actorId===b.actorId&&nat(a[0].workRemainingUJ));return a[0];}
function stock(o,id,ref,phase){const s=o.slots.filter(s=>s.id===id);check(s.length===1);const n=s[0].materialStocks.filter(x=>eq(x.ref,ref));check(n.length<=1);const g=n[0]?.[phase+'G']??0;check(nat(g));return g;}
export function metabolicPacket({observation:o,binding:b,scope,tick,barrier,attested}){
 check(attested===true&&typeof scope==='string'&&scope.length>0&&nat(tick)&&tick===barrier&&typeof b?.organismId==='string');
 const a=actor(o,b);
 return copy({version:1,scope,tick,revision:o.revision,organismId:b.organismId,actorId:a.id,physicalTimeS:o.physicalTimeS,workRemainingUJ:a.workRemainingUJ,metabolism:a.metabolism});
}
export function intakeWitness({previous:p,transition:t,command:c,binding:b,scope,tick}){
 const o=t?.observation,a=actor(p,b),z=actor(o,b),r=t?.receipt?.result;
 check(nat(tick)&&typeof scope==='string'&&t.status==='committed'&&c?.kind==='transfer-body-material'&&c.purpose==='intake'&&c.actor===a.id&&typeof c.id==='string'&&c.expectedRevision===p.revision&&o.revision===p.revision+1&&t.receipt.id===c.id&&t.receipt.kind===c.kind&&t.receipt.revision===o.revision&&t.projection?.scope===scope&&t.projection.revision===o.revision&&o.physicalTimeS===p.physicalTimeS);
 const owned=new Set([a.mechanicalBodyId,...a.segmentBodyIds]);check(!p.actors.some(x=>x.mechanicalBodyId===c.from||x.segmentBodyIds?.includes(c.from))&&owned.has(c.to)&&z.metabolism.segments.some(s=>s.bodyId===c.to));
 check(r?.contractVersion===1&&r.actorId===a.id&&r.from===c.from&&r.to===c.to&&r.purpose==='intake'&&r.phase===c.phase&&['solid','liquid'].includes(c.phase)&&nat(c.grams)&&c.grams>0&&r.grams===c.grams&&nat(r.workUJ)&&r.chemicalConversionUJ===0&&r.physicalTimeDeltaS===0&&Array.isArray(r.constituentDeltaG)&&r.constituentDeltaG.every(x=>x===0)&&eq(p.balances.constituents,o.balances.constituents));
 check(nat(c.constituent)&&eq(p.balances.constituents[c.constituent]?.ref,r.constituent)&&stock(p,c.from,r.constituent,c.phase)-stock(o,c.from,r.constituent,c.phase)===c.grams&&stock(o,c.to,r.constituent,c.phase)-stock(p,c.to,r.constituent,c.phase)===c.grams);
 const e=r.energyConversion??null;let creditedUJ=0;
 if(e){check(e.sourceBodyId===c.from&&e.consumedG===c.grams&&['potentialDebitedUJ','workCreditedUJ','unrecoveredUJ','remainingPotentialUJ'].every(k=>nat(e[k]))&&e.potentialDebitedUJ===e.workCreditedUJ+e.unrecoveredUJ);const old=p.balances.fuelLots?.find(x=>x.sourceBodyId===c.from),next=o.balances.fuelLots?.find(x=>x.sourceBodyId===c.from);check(old&&next&&old.constituent===c.constituent&&old.phase===c.phase&&next.consumedG-old.consumedG===c.grams&&next.releasedWorkUJ-old.releasedWorkUJ===e.workCreditedUJ&&next.unrecoveredUJ-old.unrecoveredUJ===e.unrecoveredUJ&&next.initialPotentialUJ-next.consumedG*next.potentialUJPerG===e.remainingPotentialUJ);creditedUJ=e.workCreditedUJ;}
 check(z.workRemainingUJ-a.workRemainingUJ===creditedUJ-r.workUJ&&o.balances.workSpentUJ-p.balances.workSpentUJ===r.workUJ&&o.balances.workRemainingUJ-p.balances.workRemainingUJ===creditedUJ-r.workUJ);
 return copy({version:1,scope,tick,organismId:b.organismId,actorId:a.id,nativeReceiptId:c.id,fromRevision:p.revision,revision:o.revision,from:c.from,to:c.to,constituent:r.constituent,phase:c.phase,grams:c.grams,handlingWorkUJ:r.workUJ,workCreditedUJ:creditedUJ,energyConversion:e,biologicalCreditAuthorized:false});
}
