// REGULATIO A: native load summaries and provenance of a coordinated correction.
const check=(b,m)=>{if(!b)throw RangeError('REGULATIO: '+m);},finite=Number.isFinite,nat=x=>Number.isSafeInteger(x)&&x>=0;
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function nativeLoadSummary(state,groups,targets,receipt){
 const constraints=(receipt.result.gripReports??[]).flatMap(r=>r.constraints??[]);
 const aggregate=(id,kind)=>{
  const source=(kind==='joints'?state.mechanics.joints:state.mechanics.grips).find(x=>x.id===id);
  check(source&&[source.maxForceN,source.maxTorqueNm].every(v=>finite(v)&&v>0),'load ceiling');
  const reports=constraints.flatMap(c=>(c[kind]??[]).filter(r=>r.id===id)).filter(r=>kind==='joints'?r.steps>0:r.solvedSteps>0);
  const fields=['peakForceN','peakTorqueNm','peakGapM'];
  check(reports.every(r=>fields.every(k=>finite(r[k])&&r[k]>=0)),'native load reports');
  const o={id,samples:reports.length,maxForceN:source.maxForceN,maxTorqueNm:source.maxTorqueNm,...Object.fromEntries(fields.map(k=>[k,reports.length?Math.max(...reports.map(r=>r[k])):null]))};
  if(kind==='grips'){
   check(reports.every(r=>nat(r.saturatedSteps)&&finite(r.lastRelativeSpeedMps)&&r.lastRelativeSpeedMps>=0),'native saturation report');
   o.saturatedSteps=reports.reduce((n,r)=>n+r.saturatedSteps,0);o.lastRelativeSpeedMps=reports.at(-1)?.lastRelativeSpeedMps??null;
  }
  return o;
 };
 return {version:1,joints:targets.map(t=>aggregate(t.jointId,'joints')),grips:groups.flatMap(g=>state.mechanics.grips.filter(x=>x.group===g.group).map(x=>aggregate(x.id,'grips')))};
}
export function validateRegulation(q){
 if(q.loadFeedback!==undefined)check(q.loadFeedback===true&&q.holdGroups,'load feedback requires active groups');
 if(q.regulation===undefined)return true;
 const r=q.regulation;
 check(q.loadFeedback===true&&!q.correction&&r?.status==='coordinated-motor-hypothesis'&&r.executionAuthorized===false&&/^[a-f0-9]{64}$/.test(r.provenance)&&nat(r.sourceRevision)&&r.sourceRevision<=q.expectedRevision&&[.5,1].includes(r.gainScale)&&same(r.holdGroups,q.holdGroups)&&Array.isArray(r.corrections)&&r.corrections.length>=1&&r.corrections.length<=16&&new Set(r.corrections.map(c=>c.jointId)).size===r.corrections.length,'regulation declaration');
 for(const c of r.corrections)check(c.status==='motor-intention-hypothesis'&&c.executionAuthorized===false&&c.provenance===r.provenance&&c.sourceRevision===r.sourceRevision&&['rad','m'].includes(c.unit)&&finite(c.target)&&finite(c.previousTarget)&&['positive','negative'].includes(c.direction)&&Array.isArray(c.coordinateInterval)&&c.coordinateInterval.length===2&&c.coordinateInterval.every(finite)&&c.coordinateInterval[0]<=c.coordinateInterval[1],'correction declaration');
 return true;
}
export function regulationSource(q,actor,records){
 if(!q.regulation)return true;
 const r=q.regulation,e=records.find(x=>x.provenance===r.provenance)?.evidence,c=e?.result.coordination,l=c?.loads;
 if(!e||!l||e.actor!==actor||e.request.observer!==q.observer||e.request.scope!==q.scope||e.request.tick>=q.tick||e.result.prepared.finalRevision!==r.sourceRevision||!same(c.groups.map(g=>g.group),q.holdGroups)||c.groups.some(g=>g.grips.some(x=>x.status!=='active')))return false;
 const all=[...l.joints,...l.grips];if(all.some(x=>x.samples===0))return false;
 const high=all.some(x=>Math.max(x.peakForceN/x.maxForceN,x.peakTorqueNm/x.maxTorqueNm)>=.8),saturated=l.grips.some(x=>x.saturatedSteps>0);
 if(r.gainScale!==(high||saturated?.5:1)||r.assessmentStatus!==(high||saturated?'loaded':'observed')||r.corrections.length!==e.result.measurements.length)return false;
 return r.corrections.every(x=>e.result.measurements.some(m=>m.jointId===x.jointId&&m.unit===x.unit&&m.target===x.previousTarget&&m.status==='observed'));
}
export function checkRegulationTargets(q,descriptor,targets){
 if(!q.regulation)return;
 check(targets.length===q.regulation.corrections.length,'correction target count');
 for(const t of targets){
  const c=q.regulation.corrections.find(c=>c.jointId===t.jointId),v=descriptor.joints.find(j=>j.sourceId===t.jointId)?.coordinate?.value;
  check(c&&t.unit===c.unit&&Math.abs(t.target-c.target)<=1e-12&&finite(v)&&v>=c.coordinateInterval[0]-1e-12&&v<=c.coordinateInterval[1]+1e-12&&(c.direction==='positive'?t.target>v:t.target<v),'current native target mismatch');
 }
}
