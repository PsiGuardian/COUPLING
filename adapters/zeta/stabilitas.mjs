// STABILITAS — read-only diagnostics derived from replay-verified native receipts.
const check=(b,m)=>{if(!b)throw RangeError('STABILITAS: '+m);};
export function stabilitasReport(feedback){
 const c=feedback?.coordination,l=c?.loads;
 check(l?.version===1&&Array.isArray(c.groups)&&Array.isArray(l.grips),'native load evidence required');
 return c.groups.map(g=>{
  const rows=l.grips.filter(r=>g.grips.some(x=>x.id===r.id)),active=g.grips.filter(x=>x.status==='active').length;
  check(rows.length===g.grips.length,'load identity');
  const observed=rows.filter(r=>r.samples>0),peak=key=>observed.length?Math.max(...observed.map(r=>r[key])):null;
  return {group:g.group,bodyId:g.bodyId,manipulatorBody:g.manipulatorBody,active,total:g.grips.length,status:active===0?'lost':active<g.grips.length?'partial':observed.length!==rows.length?'insufficient-evidence':rows.some(r=>r.saturatedSteps>0)?'saturated':'held',peakGapM:peak('peakGapM'),peakForceN:peak('peakForceN'),peakRelativeSpeedMps:peak('lastRelativeSpeedMps'),saturatedSteps:rows.reduce((n,r)=>n+r.saturatedSteps,0),interpretation:'relative speed and gap are motion indicators, not isolated proof of slip or stability'};
 });
}
