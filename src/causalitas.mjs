import {temporalObservation} from './temporis.mjs';
// CAUSALITAS: private audit provenance, not an epistemic oracle.
import {canonicalIntent} from './intent-ledger.mjs';
import {validateResult} from './contractus-registry.mjs';
const check=b=>{if(!b)throw RangeError('CAUSALITAS invalid record');};
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const token=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,95}$/.test(x);
const compare=(a,b)=>a<b?-1:a>b?1:0;
const copy=structuredClone;
function normalize(x){
 check(x&&token(x.id)&&token(x.provider)&&nat(x.timeQuanta)&&['intent','receipt','refusal','uncertain','physical','psi','observation'].includes(x.kind)&&Array.isArray(x.parents)&&x.parents.length<=64);
 const parents=Array.from(x.parents,p=>{check(token(p)&&p!==x.id);return p;}).sort(compare);
 check(new Set(parents).size===parents.length);
 check(x.nativeTick===undefined||(nat(x.nativeTick)&&x.nativeTick>0));
 check(x.transactionId===undefined||token(x.transactionId));
 return {id:x.id,provider:x.provider,timeQuanta:x.timeQuanta,kind:x.kind,parents,...(x.nativeTick===undefined?{}:{nativeTick:x.nativeTick}),...(x.transactionId===undefined?{}:{transactionId:x.transactionId})};
}
export class ProvenanceGraph{
 #rows=new Map();#scope;#limit;#last=-1;
 constructor(scope,{limit=10000}={}){check(token(scope)&&nat(limit)&&limit>0&&limit<=100000);this.#scope=scope;this.#limit=limit;}
 appendBatch(input){
  check(Array.isArray(input)&&input.length<=this.#limit);
  const pending=new Map(),existing=this.#rows;
  for(const raw of input){const r=normalize(raw),old=existing.get(r.id)??pending.get(r.id);if(old){check(JSON.stringify(old)===JSON.stringify(r));continue;}check(r.timeQuanta>=this.#last);pending.set(r.id,r);}
  check(existing.size+pending.size<=this.#limit);
  // Validate all explicit edges before mutation. No edge is inferred from proximity.
  for(const r of pending.values())for(const id of r.parents){const p=existing.get(id)??pending.get(id);check(p&&p.timeQuanta<=r.timeQuanta);}
  // Group by timestamp and topological wave, preserving original ordering exactly.
  const groups=new Map(),children=new Map(),degree=new Map(),ordered=[];
  for(const r of pending.values()){
   const group=groups.get(r.timeQuanta)??[];group.push(r);groups.set(r.timeQuanta,group);
   let count=0;for(const id of r.parents){const p=pending.get(id);if(p&&p.timeQuanta===r.timeQuanta){count++;const a=children.get(id)??[];a.push(r);children.set(id,a);}}
   degree.set(r.id,count);
  }
  for(const time of [...groups.keys()].sort((a,b)=>a-b)){
   const group=groups.get(time);let ready=group.filter(r=>degree.get(r.id)===0),visited=0;
   while(ready.length){ready.sort((a,b)=>compare(a.provider,b.provider)||compare(a.id,b.id));const next=[];for(const r of ready){ordered.push(r);visited++;for(const child of children.get(r.id)??[]){const d=degree.get(child.id)-1;degree.set(child.id,d);if(d===0)next.push(child);}}ready=next;}
   check(visited===group.length);
  }
  // All validation completes before the first mutation.
  for(const r of ordered)existing.set(r.id,r);
  if(ordered.length)this.#last=ordered.at(-1).timeQuanta;return copy(ordered);
 }
 appendConfirmedBatch(snapshot,input,{maxAgeQuanta=0}={}){
  check(Array.isArray(input)&&nat(maxAgeQuanta));
  const rows=Array.from(input,raw=>{
   const r=normalize(raw);
   const stamp=temporalObservation(snapshot,{provider:r.provider,tick:r.nativeTick,timeQuanta:r.timeQuanta},maxAgeQuanta);
   check(stamp.status==='accepted');return r;
  });
  return this.appendBatch(rows);
 }
 get(id){return copy(this.#rows.get(id)??null);}
 snapshot(){return {version:1,scope:this.#scope,limit:this.#limit,rows:copy([...this.#rows.values()])};}
 static restore(s){check(s?.version===1&&Array.isArray(s.rows));const g=new ProvenanceGraph(s.scope,{limit:s.limit});check(s.rows.length<=g.#limit);for(const raw of s.rows){const r=normalize(raw);check(!g.#rows.has(r.id)&&r.timeQuanta>=g.#last&&r.parents.every(id=>g.#rows.has(id)&&g.#rows.get(id).timeQuanta<=r.timeQuanta));g.#rows.set(r.id,r);g.#last=r.timeQuanta;}return g;}
}
// Correlation of durable records. Caller maps native clocks to the shared time grid.
// A recovered receipt is an observation at recovery time, not an invented physical timestamp.
export function transactionProvenance(entry,{intentId,resultId,intentTime,resultTime}={}){
 const i=canonicalIntent(entry?.intent);check(token(intentId)&&nat(intentTime)&&['pending','terminal'].includes(entry.state));
 const rows=[{id:intentId,provider:i.actor.provider,timeQuanta:intentTime,kind:'intent',parents:[],transactionId:i.id}];
 if(entry.state==='pending'){check(entry.result===null);return rows;}
 const r=entry.result;check(r?.intentId===i.id&&['confirmed','refused','uncertain'].includes(r.status)&&token(resultId)&&nat(resultTime)&&resultTime>=intentTime);
 if(r.status==='confirmed')validateResult(i,{status:'accepted',descriptor:{...i.capability,provider:i.target.provider}},r);
 rows.push({id:resultId,provider:i.target.provider,timeQuanta:resultTime,kind:r.status==='confirmed'?'receipt':r.status==='refused'?'refusal':'uncertain',parents:[intentId],transactionId:i.id});
 return rows;
}
// One observer's sensor boundary. No audit IDs, parent edges, source providers, or Psi labels
// enter the DTO. The trusted sensor supplies measured signals and local episode labels.
// v2 admits typed local affordances and coordinates, never audit provenance.
export function validSubjectiveKind(kind,signals,version=1){
 if(![1,2].includes(version)||typeof kind!=='string'||!Array.isArray(signals))return false;
 if(/^(witness|self)-(action|outcome):[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$/.test(kind))return true;
 if(version!==2)return false;
 if(/^affordance:[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$/.test(kind))return signals.length===1&&signals[0]?.name==='available-amount'&&token(signals[0].unit)&&Number.isFinite(signals[0].value)&&signals[0].value>=0&&Number.isFinite(signals[0].sigma)&&signals[0].sigma>=0;
 return kind==='site-position:natura-world'&&signals.length===2&&['x','z'].every(k=>signals.some(s=>s?.name===k&&s.unit==='m'&&Number.isFinite(s.value)&&s.sigma===0));
}
export class SubjectiveFeed{
 #observer;#sensor;#version;#seq=0;#tick=-1;
 constructor(observer,sensor,{version=1}={}){check(typeof observer==='string'&&observer.length>0&&observer.length<=256&&typeof sensor==='function'&&[1,2].includes(version));this.#observer=observer;this.#sensor=sensor;this.#version=version;}
 sample(tick,measurements){
  check(nat(tick)&&tick>this.#tick&&Array.isArray(measurements)&&measurements.length<=4096);
  let seq=this.#seq;const out=[];
  for(const measurement of measurements){
   const r=this.#sensor(copy(measurement),{observer:this.#observer,tick});if(r===null)continue;
   check(r&&token(r.subject)&&!r.subject.startsWith('native-vital:')&&!r.subject.startsWith('agency:')&&Array.isArray(r.signals)&&r.signals.length<=16&&validSubjectiveKind(r.kind,r.signals,this.#version));
   const signals=Array.from(r.signals,s=>{check(token(s?.name)&&token(s.unit)&&Number.isFinite(s.value)&&Number.isFinite(s.sigma)&&s.sigma>=0);return {name:s.name,unit:s.unit,value:s.value,sigma:s.sigma};});
   check(new Set(signals.map(s=>s.name)).size===signals.length&&nat(++seq));
   out.push({id:'sense:'+seq,observer:this.#observer,subject:r.subject,kind:r.kind,tick,signals});
  }
  this.#seq=seq;this.#tick=tick;return out;
 }
 snapshot(){return {version:this.#version,observer:this.#observer,sequence:this.#seq,tick:this.#tick};}
 static restore(s,sensor){check([1,2].includes(s?.version)&&nat(s.sequence)&&(s.tick===-1||nat(s.tick))&&(s.tick!==-1||s.sequence===0));const f=new SubjectiveFeed(s.observer,sensor,{version:s.version});f.#seq=s.sequence;f.#tick=s.tick;return f;}
}

// Append the recovery observation without replacing the original uncertain record.
export function recordRecovery(graph,entry,{intentId,uncertaintyId,resultId,resultTime}={}){
 check(graph instanceof ProvenanceGraph&&token(intentId)&&token(uncertaintyId)&&token(resultId)&&nat(resultTime));
 const i=canonicalIntent(entry?.intent),prior=graph.get(intentId),uncertain=graph.get(uncertaintyId);
 check(entry.state==='terminal'&&entry.result?.status==='confirmed'&&prior?.kind==='intent'&&prior.transactionId===i.id&&prior.provider===i.actor.provider&&uncertain?.kind==='uncertain'&&uncertain.transactionId===i.id&&uncertain.provider===i.target.provider&&uncertain.parents.length===1&&uncertain.parents[0]===intentId&&resultTime>=uncertain.timeQuanta);
 const [,result]=transactionProvenance(entry,{intentId,resultId,intentTime:prior.timeQuanta,resultTime});
 return graph.appendBatch([{...result,parents:[intentId,uncertaintyId]}]);
}
