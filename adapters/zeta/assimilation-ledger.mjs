// ASSIMILATIO: reserve acquired matter in dedicated native vessels; no ingestion.
import {prepareResourceAcquisition} from './subsistentia-resource.mjs';
const check=b=>{if(!b)throw RangeError('ASSIMILATIO acquisition ledger');};
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const token=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,95}$/.test(x);
const copy=structuredClone,eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function initAcquisitionLedger(){return {version:1,rows:[]};}
export function validateAcquisitionLedger(ledger,world,{scope,tick,bindings}){
 const {observation:o}=world.observe(),state=world.nativeState();
 check(ledger?.version===1&&Array.isArray(ledger.rows)&&ledger.rows.length<=1024&&Array.isArray(bindings)&&o.revision===state.revision&&Array.isArray(state.journal)&&Array.isArray(o.slots));
 const ids=new Set(),owners=new Map(),totals=new Map(),journal=new Map(state.journal.map(j=>[j.id,j]));
 for(const r of ledger.rows){
  check(r?.version===1&&r.scope===scope&&nat(r.tick)&&r.tick<tick&&token(r.nativeReceiptId)&&!ids.has(r.nativeReceiptId)&&nat(r.fromRevision)&&r.revision===r.fromRevision+1&&r.revision<=o.revision&&nat(r.grams)&&r.grams>0&&nat(r.workUJ)&&r.status==='acquired'&&r.ingestionConfirmed===false&&r.biologicalCreditAuthorized===false&&['food','water'].includes(r.kind)&&r.phase===(r.kind==='water'?'liquid':'solid')&&token(r.to)&&token(r.from)&&r.from!==r.to&&token(r.materialRef?.id)&&nat(r.materialRef?.revision)&&r.materialRef.revision>0);
  ids.add(r.nativeReceiptId);
  const j=journal.get(r.nativeReceiptId),c=r.command,op=c?.operation;
  check(j&&eq(JSON.parse(j.command),c)&&eq(j.receipt,r.receipt)&&c.kind==='matter'&&c.id===r.nativeReceiptId&&c.expectedRevision===r.fromRevision&&op?.kind==='transfer'&&op.actor===r.actorId&&op.from===r.from&&op.to===r.to&&op.phase===r.phase&&op.grams===r.grams&&eq(state.matter.materials[op.constituent]?.ref,r.materialRef)&&r.receipt?.revision===r.revision&&r.receipt.result?.grams===r.grams&&r.receipt.result?.workUJ===r.workUJ);
  // Dead owners retain the reservation; no ownership reassignment by absence.
  const owner=owners.get(r.to);check(owner===undefined||owner===r.organismId);owners.set(r.to,r.organismId);
  const live=bindings.find(b=>b.organismId===r.organismId);if(live)check(live.actorId===r.actorId);
  const k=JSON.stringify([r.to,r.materialRef.id,r.materialRef.revision,r.phase]),n=(totals.get(k)??0)+r.grams;check(nat(n));totals.set(k,n);
 }
 for(const [k,n] of totals){
  const [to,id,rev,phase]=JSON.parse(k),s=o.slots.find(s=>s.id===to);check(s?.kind==='vessel'&&!o.bodies.some(b=>b.materialSlotId===to));
  const stock=s.materialStocks.find(m=>m.ref.id===id&&m.ref.revision===rev)?.[phase+'G']??0;check(nat(stock)&&stock>=n);
 }
 return true;
}
export function stageAcquisitions(world,ledger,requests,{scope,tick,bindings}){
 check(Array.isArray(requests)&&requests.length<=64&&ledger.rows.length+requests.length<=1024);
 validateAcquisitionLedger(ledger,world,{scope,tick,bindings});
 const rows=copy(ledger.rows),ids=new Set(rows.map(r=>r.nativeReceiptId)),owners=new Map(rows.map(r=>[r.to,r.organismId]));
 for(const q of requests){
  check(q?.scope===scope&&q.tick===tick&&q.attested===true&&token(q.operationId)&&!ids.has(q.operationId)&&!owners.has(q.association?.slotId));
  const b=bindings.find(b=>b.organismId===q.binding?.organismId);check(b&&eq(b,q.binding));
  const to=q.association?.destinationSlotId,owner=owners.get(to);check(owner===undefined||owner===b.organismId);
  // Only accept the attestation at the actual post-advance physical revision.
  const r=prepareResourceAcquisition(world,q);ids.add(r.nativeReceiptId);owners.set(r.to,r.organismId);rows.push(r);
 }
 const next={version:1,rows};validateAcquisitionLedger(next,world,{scope,tick:tick+1,bindings});
 return {ledger:next,acquisitions:copy(rows.slice(ledger.rows.length))};
}
