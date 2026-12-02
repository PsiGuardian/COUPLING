// STRUCTURA observation adapter. No constitutive law, no inferred fracture force.
const check=b=>{if(!b)throw RangeError('STRUCTURA invalid native transition');};
const id=x=>typeof x==='string'&&x.length>0&&x.length<=256;
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const finite=x=>typeof x==='number'&&Number.isFinite(x);
const copy=x=>structuredClone(x);
function links(obs){
 check(obs?.domain==='physical-world'&&nat(obs.revision)&&Array.isArray(obs.links));
 const out=new Map();for(const l of obs.links){
  check(id(l.id)&&id(l.a)&&id(l.b)&&l.a!==l.b&&!out.has(l.id)&&typeof l.broken==='boolean'&&finite(l.currentLengthM)&&l.currentLengthM>=0&&finite(l.restLengthM)&&l.restLengthM>0);
  out.set(l.id,l);
 }return out;
}
// Accept only consecutive committed native transitions from a trusted world adapter.
export function structuralTransition(previous,committed){
 const next=committed?.observation,before=links(previous),after=links(next);
 check(committed.status==='committed'&&next.revision===previous.revision+1&&committed.receipt?.revision===next.revision);
 const rows=[];
 for(const [key,p] of before){
  const n=after.get(key);check(n&&n.a===p.a&&n.b===p.b&&n.restLengthM===p.restLengthM&&(!p.broken||n.broken));
  rows.push({id:key,a:n.a,b:n.b,status:p.broken?'broken':n.broken?'lost':'active',lengthM:n.currentLengthM,extensionM:n.currentLengthM-n.restLengthM,deltaLengthM:n.currentLengthM-p.currentLengthM});
 }
 for(const [key,n] of after)if(!before.has(key))rows.push({id:key,a:n.a,b:n.b,status:n.broken?'broken':'created',lengthM:n.currentLengthM,extensionM:n.currentLengthM-n.restLengthM,deltaLengthM:null});
 rows.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
 const loss=committed.receipt.kind==='advance'?committed.receipt.result?.fractureLossJ:null;
 check(loss===null||finite(loss)&&loss>=0);
 return {version:1,fromRevision:previous.revision,toRevision:next.revision,rows,nativeFractureLossJ:loss};
}
// Host must bind the native link to the particular admitted contribution and
// attest local visibility. No broadcast or automatic inference from component IDs.
export function structuralLossEvent(report,{offer,linkId,observer,tick,admitted}){
 check(admitted===true&&id(observer)&&nat(tick)&&offer&&id(offer.id)&&[offer.requester,offer.recipient].includes(observer)&&tick>=offer.tick+2);
 const l=report.rows.find(r=>r.id===linkId&&r.status==='lost');
 if(!l)return null;
 const matches=[offer.first,offer.second].filter(a=>a?.operation==='bond'&&a.unit==='link'&&a.amount===1&&((a.from===l.a&&a.to===l.b)||(a.from===l.b&&a.to===l.a)));
 if(matches.length!==1)return null;
 const a=matches[0],sig=(name,unit,value)=>({name,unit,value,sigma:0});
 return copy({id:'structural-loss:'+report.toRevision+':'+linkId,observer,tick,subject:linkId,kind:'structural-link-lost',signals:[sig('offer:'+offer.id,'label',1),sig('from:'+a.from,'label',1),sig('to:'+a.to,'label',1),sig('lost','boolean',1)]});
}
