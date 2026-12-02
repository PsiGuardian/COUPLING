const id=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,95}$/.test(x);
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const check=b=>{if(!b)throw new RangeError('CONTRACTUS invalid record');};
export function persistentRef(provider,kind,key,generation=0){check([provider,kind,key].every(id)&&nat(generation));return {provider,kind,key,generation};}
const ref=x=>persistentRef(x?.provider,x?.kind,x?.key,x?.generation);
function cap(x){check(id(x?.capability)&&typeof x.contractVersion==='string'&&/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(x.contractVersion)&&id(x.unit)&&id(x.frame));return {capability:x.capability,contractVersion:x.contractVersion,unit:x.unit,frame:x.frame};}
export class ProviderRegistry {
 #providers=new Map();
 register(provider,offers){check(id(provider)&&!this.#providers.has(provider)&&Array.isArray(offers)&&offers.length>0);const rows=Array.from(offers,cap);check(new Set(rows.map(r=>JSON.stringify(r))).size===rows.length);this.#providers.set(provider,rows);}
 negotiate(request){const c=cap(request),matches=[];for(const [provider,rows] of this.#providers)for(const r of rows)if(JSON.stringify(r)===JSON.stringify(c))matches.push({...r,provider});return matches.length===1?{status:'accepted',descriptor:matches[0]}:{status:'refused',reason:matches.length?'ambiguous-provider':'no-compatible-provider'};}
}
// Correlation and provider boundary only, not a physical or transactional proof.
export function normalizeIntent(x){check(id(x?.id)&&nat(x.tick));return {id:x.id,tick:x.tick,actor:ref(x.actor),target:ref(x.target),capability:cap(x.capability)};}
export function validateResult(intent,selection,result){const i=normalizeIntent(intent);check(selection?.status==='accepted'&&id(selection.descriptor?.provider)&&JSON.stringify(cap(selection.descriptor))===JSON.stringify(i.capability)&&i.target.provider===selection.descriptor.provider);check(result?.intentId===i.id&&result.provider===selection.descriptor.provider&&nat(result.tick)&&result.tick>=i.tick&&['confirmed','refused'].includes(result.status));check(result.status==='confirmed'?id(result.receiptId):id(result.reason));return {intentId:i.id,provider:result.provider,tick:result.tick,status:result.status,...(result.status==='confirmed'?{receiptId:result.receiptId}:{reason:result.reason})};}
