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
  if(before.observation.perfusion){
   const old=before.observation.perfusion,next=after.perfusion,p=receipt.perfusion,pump=q?.pumpWorkUJ??0,work=q?.transportedWorkUJ??0;
   req(next&&p?.networkId===networkId&&p.pumpWorkUJ===pump&&p.transportedWorkUJ===work&&old.regionalRemainingUJ-next.regionalRemainingUJ===pump&&old.actorRemainingUJ-next.actorRemainingUJ===pump+(receipt.transfer?.workUJ??0),'native regional ledger');
   for(const a of old.regions){
    const b=next.regions.find(x=>x.bodyId===a.bodyId),delta=(q?.to===a.bodyId?work:0)-(q?.from===a.bodyId?work+pump:0);
    req(b&&b.remainingUJ-a.remainingUJ===delta,'native regional transfer');
   }
  }
  return copy({version:1,status:'prepared-not-published',expectedRevision,command,plan:before.native,state:r.state,receipt:r.receipt,observation:after});
 }
 function observeRegional(state,networkId){
  req(hydros.perfusioPort?.version===1&&typeof hydros.perfusioPort.observe==='function','native PERFUSIO port required');
  const native=hydros.perfusioPort.observe(copy(state),networkId),network=observe(state,networkId);
  req(equal(native,network.perfusion),'native regional observation correlation');return copy(native);
 }
 function prepareAllocation({state,networkId,actorId,bodyId,direction,workUJ,expectedRevision,transactionId}={}){
  req(id(transactionId)&&Number.isSafeInteger(expectedRevision)&&expectedRevision===state?.revision&&id(actorId)&&id(bodyId)&&['allocate','release'].includes(direction)&&Number.isSafeInteger(workUJ)&&workUJ>0,'allocation declaration');
  const old=observeRegional(state,networkId);req(old.actorId===actorId&&old.regions.some(r=>r.bodyId===bodyId),'regional allocation identity');
  const command={id:transactionId,kind:'allocate-regional-work',expectedRevision,actor:actorId,networkId,bodyId,direction,workUJ};
  const r=p.step(copy(state),copy(command)),receipt=r.receipt?.result,next=observeRegional(r.state,networkId),delta=direction==='allocate'?workUJ:-workUJ;
  req(!r.retry&&r.state.revision===expectedRevision+1&&r.receipt.id===transactionId&&r.receipt.kind===command.kind&&receipt?.actorId===actorId&&receipt.networkId===networkId&&receipt.bodyId===bodyId&&receipt.direction===direction&&receipt.workUJ===workUJ,'allocation receipt');
  req(next.actorRemainingUJ===old.actorRemainingUJ&&next.physicalTimeS===old.physicalTimeS&&next.regionalRemainingUJ-old.regionalRemainingUJ===delta&&next.actorUnallocatedUJ-old.actorUnallocatedUJ===-delta,'allocation conservation');
  for(const a of old.regions)req(next.regions.find(b=>b.bodyId===a.bodyId)?.remainingUJ-a.remainingUJ===(a.bodyId===bodyId?delta:0),'allocation scope');
  return copy({version:1,status:'prepared-not-published',expectedRevision,command,state:r.state,receipt:r.receipt,observation:next});
 }
 function observeRepair(state,networkId){
  req(hydros.regeneratioPort?.version===1&&typeof hydros.regeneratioPort.observe==='function','native REGENERATIO port required');
  const native=hydros.regeneratioPort.observe(copy(state),networkId),regional=observeRegional(state,networkId);
  req(native?.version===1&&native.networkId===networkId&&native.actorId===regional.actorId&&native.physicalTimeS===regional.physicalTimeS&&native.regions.length===regional.regions.length&&new Set(native.regions.map(r=>r.bodyId)).size===native.regions.length&&native.regions.every(a=>regional.regions.find(b=>b.bodyId===a.bodyId)?.remainingUJ===a.remainingWorkUJ),'native repair observation correlation');
  return copy(native);
 }
 function prepareRepair({state,networkId,actorId,from,to,constituent,grams,proposal,expectedRevision,transactionId}={}){
  req(id(transactionId)&&Number.isSafeInteger(expectedRevision)&&expectedRevision===state?.revision&&id(actorId)&&id(from)&&id(to)&&from!==to&&Number.isSafeInteger(constituent)&&constituent>=0&&Number.isSafeInteger(grams)&&grams>0,'repair declaration');
  req(proposal&&Object.keys(proposal).every(k=>['sourceShape','targetShape','jointAnchors'].includes(k))&&proposal.sourceShape&&proposal.targetShape,'repair geometry proposal');
  const old=observeRepair(state,networkId),energyBefore=observeRegional(state,networkId),region=old.regions.find(r=>r.bodyId===to);
  req(old.actorId===actorId&&region&&region.repairConstituentIndex===constituent,'repair region identity');
  const command={id:transactionId,kind:'repair-tissue',expectedRevision,actor:actorId,networkId,from,to,constituent,grams,...copy(proposal)};
  const r=p.step(copy(state),copy(command)),receipt=r.receipt?.result,next=observeRepair(r.state,networkId),energyAfter=observeRegional(r.state,networkId),target=next.regions.find(x=>x.bodyId===to);
  req(!r.retry&&r.state.revision===expectedRevision+1&&r.receipt.id===transactionId&&r.receipt.kind===command.kind&&receipt?.actorId===actorId&&receipt.networkId===networkId&&receipt.bodyId===to&&receipt.repairMaterialG===grams&&receipt.transfer?.from===from&&receipt.transfer.to===to&&receipt.transfer.grams===grams&&receipt.transfer.phase==='solid','native repair receipt');
  req(receipt.damageBefore===region.damage&&receipt.damageAfter===target.damage&&region.damage-target.damage===receipt.pointsRestored&&target.repairMaterialG-region.repairMaterialG===grams&&target.repairSpentUJ-region.repairSpentUJ===receipt.repairWorkUJ&&target.remainingWorkUJ===region.remainingWorkUJ-receipt.repairWorkUJ,'native integrity and local funding');
  if(proposal.jointAnchors!==undefined){req(Array.isArray(proposal.jointAnchors)&&proposal.jointAnchors.every(p=>receipt.transfer.jointChanges?.some(j=>j.jointId===p.jointId&&j.migration&&equal(j.anchorALocalM,p.anchorALocalM)&&equal(j.anchorBLocalM,p.anchorBLocalM))),'native anchor migration receipt');}
  req(energyBefore.actorRemainingUJ-energyAfter.actorRemainingUJ===receipt.repairWorkUJ+receipt.handlingWorkUJ&&energyBefore.regionalRemainingUJ-energyAfter.regionalRemainingUJ===receipt.repairWorkUJ&&next.physicalTimeS===old.physicalTimeS,'native repair conservation');
  for(const a of old.regions)if(a.bodyId!==to)req(equal(a,next.regions.find(b=>b.bodyId===a.bodyId)),'repair region scope');
  return copy({version:1,status:'prepared-not-published',expectedRevision,command,state:r.state,receipt:r.receipt,observation:next});
 }
 function observeIntegrity(state,networkId){
  req(hydros.aeternitasPort?.version===1&&typeof hydros.aeternitasPort.observe==='function','native AETERNITAS port required');
  const native=hydros.aeternitasPort.observe(copy(state),networkId),network=observe(state,networkId),repair=observeRepair(state,networkId);
  req(equal(native,network.aeternitas)&&native.actorId===repair.actorId&&native.physicalTimeS===repair.physicalTimeS&&native.regions.length===repair.regions.length&&new Set(native.regions.map(r=>r.bodyId)).size===native.regions.length&&native.regions.every(a=>{const b=repair.regions.find(b=>b.bodyId===a.bodyId);return b&&a.integrityPPM===b.integrityPPM&&a.damage===b.damage&&a.remainingWorkUJ===b.remainingWorkUJ;}),'native integrity correlation');
  return copy(native);
 }
 function prepareRestoration(input){
  const before=observeIntegrity(input.state,input.networkId),r=prepareRepair(input),after=observeIntegrity(r.state,input.networkId),target=after.regions.find(a=>a.bodyId===input.to),prior=before.regions.find(a=>a.bodyId===input.to);
  req(target&&prior&&target.integrityPPM-prior.integrityPPM===r.receipt.result.pointsRestored&&target.motorPPM>=prior.motorPPM&&target.vascularPPM>=prior.vascularPPM,'native restoration response');
  for(const a of before.regions)if(a.bodyId!==input.to){const b=after.regions.find(b=>b.bodyId===a.bodyId);req(b&&b.integrityPPM===a.integrityPPM&&b.motorPPM===a.motorPPM&&b.vascularPPM===a.vascularPPM,'native restoration scope');}
  return copy({...r,capacityBefore:before,capacityAfter:after});
 }
 function prepareReconfiguration({state,networkId,actorId,edges,expectedRevision,transactionId}={}){
  req(id(transactionId)&&Number.isSafeInteger(expectedRevision)&&expectedRevision===state?.revision&&id(actorId)&&Array.isArray(edges)&&edges.length>0&&edges.every(e=>e&&Object.keys(e).length===3&&id(e.edgeId)&&id(e.a)&&id(e.b)),'topology declaration');
  const before=observe(state,networkId);req(before.actorId===actorId,'network authority');
  const command={id:transactionId,kind:'reconfigure-vascular-network',expectedRevision,actor:actorId,networkId,edges:copy(edges)};
  const r=p.step(copy(state),copy(command)),receipt=r.receipt?.result,after=observe(r.state,networkId);
  const nominal=es=>es.map(e=>({id:e.id,a:e.a,b:e.b,conductanceGPerPaS:e.conductanceGPerPaS,maxRateGps:e.maxRateGps}));
  const ledger=x=>{const {fractions,...rest}=x.ledger;return rest;};
  req(!r.retry&&r.state.revision===expectedRevision+1&&r.receipt.id===transactionId&&r.receipt.kind===command.kind&&receipt?.actorId===actorId&&receipt.networkId===networkId&&receipt.topologyRevision===(before.topologyRevision??0)+1&&receipt.topologyRevision===after.topologyRevision,'native topology receipt');
  req(equal(receipt.edgesBefore,nominal(before.edges))&&equal(receipt.edgesAfter,nominal(after.edges))&&equal(receipt.edgesAfter.map(e=>({edgeId:e.id,a:e.a,b:e.b})),edges),'native topology correlation');
  req(equal(before.compartments,after.compartments)&&equal(before.perfusion,after.perfusion)&&equal(ledger(before),ledger(after))&&after.physicalTimeS===before.physicalTimeS&&equal(r.state.matter,state.matter)&&equal(r.state.mechanics.bodies,state.mechanics.bodies)&&receipt.mechanicalEnergyChangeJ===0,'native topology conservation');
  return copy({version:1,status:'prepared-not-published',expectedRevision,command,state:r.state,receipt:r.receipt,observation:after});
 }
 return Object.freeze({version:1,observe,plan,prepare,observeRegional,prepareAllocation,observeRepair,prepareRepair,observeIntegrity,prepareRestoration,prepareReconfiguration});
}
