// GESTUS VIVENS A: geometric samples are not commands. Native actuation remains authoritative.
import {createHash} from 'node:crypto';
import {nativeLoadSummary,validateRegulation,regulationSource,checkRegulationTargets} from './regulatio.mjs';
import {validateHoldGroups,admitCoordination,anatomicalChains,coordinationMeasurement} from './coordinatio.mjs';
const check=(b,m)=>{if(!b)throw RangeError('GESTUS VIVENS: '+m);};
const cp=structuredClone,nat=x=>Number.isSafeInteger(x)&&x>=0,id=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,47}$/.test(x);
const canon=x=>Array.isArray(x)?x.map(canon):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canon(x[k])])):x;
const hash=x=>createHash('sha256').update(JSON.stringify(canon(x))).digest('hex'),eq=(a,b)=>hash(a)===hash(b);
export function gestureRequest(q){
 check(q&&id(q.id)&&id(q.scope)&&typeof q.observer==='string'&&/^.+:human:[1-9][0-9]*$/.test(q.observer)&&nat(q.tick)&&nat(q.expectedRevision)&&id(q.rootRole)&&Array.isArray(q.bindings)&&q.bindings.length>=2&&q.bindings.length<=32&&Array.isArray(q.mapping)&&q.mapping.length>=1&&q.mapping.length<=16&&q.sequence?.contract==='C20-gesture'&&Number.isFinite(q.timeS)&&q.timeS>=0&&Number.isFinite(q.durationS)&&q.durationS>=1e-6&&q.durationS<=1&&nat(q.minSubsteps)&&nat(q.maxSubsteps)&&q.minSubsteps>=1&&q.minSubsteps<=q.maxSubsteps&&q.maxSubsteps<=128&&nat(q.iterations)&&q.iterations>=1&&q.iterations<=64&&nat(q.maxWorkUJ)&&Number.isFinite(q.gain)&&q.gain>0&&q.gain<=10&&Number.isFinite(q.activationCostW)&&q.activationCostW>0&&q.activationCostW<=1e6,'request');
 check(['activationCostW,bindings,durationS,expectedRevision,gain,id,iterations,mapping,maxSubsteps,maxWorkUJ,minSubsteps,observer,rootRole,scope,sequence,tick,timeS','activationCostW,bindings,correction,durationS,expectedRevision,gain,id,iterations,mapping,maxSubsteps,maxWorkUJ,minSubsteps,observer,rootRole,scope,sequence,tick,timeS'].includes(Object.keys(q).filter(k=>!['holdGroups','loadFeedback','regulation'].includes(k)).sort().join(',')),'request fields');
 if(q.holdGroups!==undefined)validateHoldGroups(q);validateRegulation(q);
 if(q.correction!==undefined){const c=q.correction;check(c?.status==='motor-intention-hypothesis'&&c.executionAuthorized===false&&id(c.jointId)&&['rad','m'].includes(c.unit)&&Number.isFinite(c.target)&&Number.isFinite(c.previousTarget)&&['positive','negative'].includes(c.direction)&&Array.isArray(c.coordinateInterval)&&c.coordinateInterval.length===2&&c.coordinateInterval.every(Number.isFinite)&&c.coordinateInterval[0]<=c.coordinateInterval[1]&&nat(c.sourceRevision)&&c.sourceRevision<=q.expectedRevision&&/^[a-f0-9]{64}$/.test(c.provenance),'correction declaration');}
 return cp(q);
}
export function prepareGesture(h,m,state,q,actor){
 check(state.revision===q.expectedRevision&&h?.dynamicCompositionPort?.version===1&&typeof m?.bindGestureTargets==='function'&&typeof m?.describeObservedComposition==='function','provider/revision');
 const a=state.matter.actors.find(x=>x.id===actor),root=state.actorBindings.find(x=>x.actorId===actor)?.bodyId;
 const owned=new Set([root,...state.actorSegments.filter(x=>x.actorId===actor).map(x=>x.bodyId)]);
 check(a&&root&&q.maxWorkUJ<=a.workUJ&&!state.locomotion?.some(x=>x.actorId===actor)&&q.bindings.every(b=>owned.has(b.bodyId))&&q.bindings.some(b=>b.role===q.rootRole&&b.bodyId===root),'anatomical binding or controller conflict');
 const describe=s=>m.describeObservedComposition(q.scope,h.physicalObservationPortV5.world(s,{includeContacts:false}),{rootRole:q.rootRole,bindings:cp(q.bindings)});
 const descriptor=describe(state),targets=m.bindGestureTargets(q.sequence,q.timeS,descriptor,q.mapping);
 if(q.correction){const c=q.correction,t=targets.bindings[0],value=descriptor.joints.find(j=>j.sourceId===c.jointId)?.coordinate?.value;check(targets.bindings.length===1&&t.jointId===c.jointId&&t.unit===c.unit&&Math.abs(t.target-c.target)<=1e-12&&Number.isFinite(value)&&value>=c.coordinateInterval[0]-1e-12&&value<=c.coordinateInterval[1]+1e-12&&(c.direction==='positive'?t.target>value:t.target<value),'native correction target or coordinate mismatch');}
 const chains=q.holdGroups?anatomicalChains(state,q,actor,targets.bindings):null;
 checkRegulationTargets(q,descriptor,targets.bindings);
 const contractions=targets.bindings.map(t=>{
  const j=state.mechanics.joints.find(j=>j.id===t.jointId),o=descriptor.joints.find(j=>j.sourceId===t.jointId);
  check(j&&owned.has(j.a)&&owned.has(j.b)&&j.ownerBody===root&&j.maxMotorEffort>0&&o?.coordinate?.unit===t.unit,'native owned motor');
  const e=t.target-o.coordinate.value,u=Math.max(-1,Math.min(1,q.gain*(q.regulation?.gainScale??1)*e));return {actor,jointId:j.id,positive:Math.max(0,u),negative:Math.max(0,-u),activationCostW:q.activationCostW};
 });
 const plan={version:1,id:'gvi:'+q.id,expectedRevision:q.expectedRevision,maxDurationS:q.durationS,maxCommands:1,maxTransitions:2,budgets:[{actorId:actor,maxWorkUJ:q.maxWorkUJ}],entry:'move',nodes:[{id:'move',kind:'primitive',primitive:{kind:'stable-advance',durationS:q.durationS,minSubsteps:q.minSubsteps,maxSubsteps:q.maxSubsteps,iterations:q.iterations,contractions},next:'done'},{id:'done',kind:'finish',conditions:[]}]};
 const v=h.cinematicaPhysicalWorldPort,p=h.dynamicCompositionPort.prepareMotus(state,plan),after=v.restore(p.checkpoint),end=describe(after),b=v.audit(state),a2=v.audit(after);
 check(p.committed===false&&p.finalRevision===state.revision+1&&p.frames.length===1&&p.receipt.physicalDurationS>0&&eq(b.constituentG,a2.constituentG)&&b.workRemainingUJ-a2.workRemainingUJ===p.receipt.workUJ,'native closure');
 const measurements=targets.bindings.map(t=>{const before=descriptor.joints.find(j=>j.sourceId===t.jointId).coordinate.value,last=end.joints.find(j=>j.sourceId===t.jointId)?.coordinate;return {jointId:t.jointId,unit:t.unit,target:t.target,before,after:last?.value??null,error:last?t.target-last.value:null,status:last?'observed':'joint-unavailable'};});
 return {prepared:p,targets,contractions,measurements,workUJ:p.receipt.workUJ,durationS:p.receipt.physicalDurationS,...(chains?{coordination:{...coordinationMeasurement(state,after,chains,p.receipt.stages[0].receipt,actor),...(q.loadFeedback?{loads:nativeLoadSummary(state,chains,targets.bindings,p.receipt.stages[0].receipt)}:{})}}:{})};
}
export function correctionSource(q,actor,records){
 if(!q.correction)return true;
 const c=q.correction,r=records.find(r=>r.provenance===c.provenance),e=r?.evidence,m=e?.result.measurements.find(m=>m.jointId===c.jointId);
 return !!e&&e.request.observer===q.observer&&e.request.scope===q.scope&&e.actor===actor&&e.request.tick<q.tick&&e.result.prepared.finalRevision===c.sourceRevision&&m?.status==='observed'&&m.unit===c.unit&&m.target===c.previousTarget;
}
export function verifyGestureHistory(h,m,pins,records,state,scope,manipulationRecords=[],reservationEvents=[]){
 check(Array.isArray(records),'ledger');let rev=-1;const ids=new Set(),prior=[];
 for(const r of records){const e=r?.evidence;check(e?.version===1&&eq(e.pins,pins)&&hash(e)===r.provenance,'provenance');const q=gestureRequest(e.request),before=h.cinematicaPhysicalWorldPort.restore(cp(e.before));check(q.scope===scope&&!ids.has(q.id)&&q.expectedRevision>=rev&&correctionSource(q,e.actor,prior)&&regulationSource(q,e.actor,prior),'chronology or correction source');if(q.holdGroups){check(nat(e.reservationCursor)&&e.reservationCursor<=reservationEvents.length,'coordination reservation cursor');const leases=reservationEvents.slice(0,e.reservationCursor).map(r=>r.evidence);check(leases.every(l=>l.request.tick<=q.tick&&l.request.expectedRevision<=q.expectedRevision),'coordination reservation chronology');admitCoordination(h,before,q,e.actor,manipulationRecords.filter(r=>r.evidence.request.expectedRevision<q.expectedRevision),leases);}const p=prepareGesture(h,m,before,q,e.actor);check(eq(p,e.result)&&p.prepared.finalRevision<=state.revision,'native replay');const stage=p.prepared.receipt.stages[0],j=state.journal.find(x=>x.id===stage.command.id);check(j&&eq(j.receipt,stage.receipt)&&eq(JSON.parse(j.command),stage.command),'native receipt');rev=p.prepared.finalRevision;ids.add(q.id);prior.push(r);}return true;
}
