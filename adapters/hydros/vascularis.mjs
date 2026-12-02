// COUPLING transports native plans, never computes pressure, grams or work.
const req=(x,m)=>{if(!x)throw RangeError('COUPLING VASCULARIS: '+m)};
const copy=structuredClone,id=x=>typeof x==='string'&&x.length>0;
const equal=(a,b)=>a===b||!!a&&!!b&&typeof a==='object'&&typeof b==='object'&&Array.isArray(a)===Array.isArray(b)&&Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>Object.hasOwn(b,k)&&equal(a[k],b[k]));
export function connectVascularis(hydros){
 const v=hydros?.vascularisPort,p=hydros?.cinematicaPhysicalWorldPort;
 req(v?.version===1&&typeof v.observe==='function'&&typeof v.plan==='function'&&typeof p?.step==='function','native ports required');
 function observe(state,networkId){
  req(state?.version===5&&id(networkId),'world/network identity');
  const o=v.observe(copy(state),networkId);req(o?.version===1&&o.networkId===networkId&&o.physicalTimeS===state.mechanics.timeS,'native observation');
  return copy(o);
 }
 function plan(state,networkId){
  const observation=observe(state,networkId),native=v.plan(copy(state),networkId);
  req(native?.version===1&&native.networkId===networkId&&native.actorId===observation.actorId&&native.physicalTimeS===observation.physicalTimeS&&native.constituent===observation.constituentIndex,'native plan correlation');
  req(native.selected===null||Number.isSafeInteger(native.selected.grams)&&native.selected.grams>0&&native.candidates.some(c=>equal(c,native.selected)),'native transfer witness');
  return copy({version:1,expectedRevision:state.revision,networkId,observation,native});
 }
 function prepare({state,networkId,expectedRevision,transactionId,proposal}={}){
  req(id(transactionId)&&Number.isSafeInteger(expectedRevision)&&expectedRevision===state?.revision,'transaction revision');
  const before=plan(state,networkId),q=before.native.selected;
  req(before.native.elapsedS>0,'elapsed physical time required');
  if(q)req(proposal&&Object.keys(proposal).every(k=>['sourceShape','targetShape'].includes(k))&&proposal.sourceShape&&proposal.targetShape,'native plan requires geometry proposal only');
  else req(proposal===undefined,'no-flow plan has no geometry');
  const command={id:transactionId,kind:'circulate-material',expectedRevision,networkId,...(q?copy(proposal):{})};
  const r=p.step(copy(state),copy(command)),receipt=r.receipt?.result;
  req(!r.retry&&r.state?.revision===expectedRevision+1&&r.receipt?.id===transactionId&&r.receipt?.kind===command.kind&&receipt?.networkId===networkId&&equal(receipt.selected,q),'native receipt correlation');
  req(q?receipt.transfer?.grams===q.grams&&receipt.transfer.from===q.from&&receipt.transfer.to===q.to:receipt.transfer===null,'native transfer correlation');
  const after=observe(r.state,networkId);
  req(after.ledger.samples===before.observation.ledger.samples+1&&after.ledger.transportedG-before.observation.ledger.transportedG===(q?.grams??0)&&after.physicalTimeS===before.observation.physicalTimeS,'native sample ledger');
  return copy({version:1,status:'prepared-not-published',expectedRevision,command,plan:before.native,state:r.state,receipt:r.receipt,observation:after});
 }
 return Object.freeze({version:1,observe,plan,prepare});
}
