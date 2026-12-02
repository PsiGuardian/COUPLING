// PRAXIS A: activity ledger over native atomic attempts; no independent physics.
const check=(b,m)=>{if(!b)throw RangeError('PRAXIS: '+m);};
const cp=structuredClone,nat=x=>Number.isSafeInteger(x)&&x>=0,id=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,31}$/.test(x);
export function praxisEvent(q){
 check(q&&id(q.id)&&id(q.activityId)&&typeof q.scope==='string'&&typeof q.observer==='string'&&/^.+:human:[1-9][0-9]*$/.test(q.observer)&&nat(q.tick)&&nat(q.expectedRevision),'event identity');
 const keys=Object.keys(q).sort().join(',');
 if(q.kind==='start')check(keys==='activityId,expectedRevision,id,kind,maxAttempts,maxWorkUJ,observer,scope,tick'&&nat(q.maxAttempts)&&q.maxAttempts>=1&&q.maxAttempts<=32&&nat(q.maxWorkUJ),'activity limits');
 else check(['pause','resume','cancel'].includes(q.kind)&&keys==='activityId,expectedRevision,id,kind,observer,scope,tick','event declaration');
 return cp(q);
}
export function praxisState(events,records,scope){
 const map=new Map(),ids=new Set();let last=-1,revision=-1;
 for(const [index,e] of events.entries()){
  const q=praxisEvent(e.request);check(q.scope===scope&&q.tick>=last&&q.expectedRevision>=revision&&!ids.has(q.id)&&typeof e.actor==='string'&&e.actor.length>0&&e.cursor===index+1,'chronology');last=q.tick;revision=q.expectedRevision;ids.add(q.id);
  if(q.kind==='start'){check(!map.has(q.activityId),'duplicate activity');map.set(q.activityId,{id:q.activityId,observer:q.observer,actor:e.actor,status:'active',maxAttempts:q.maxAttempts,maxWorkUJ:q.maxWorkUJ,createdTick:q.tick,updatedTick:q.tick,cursor:e.cursor});}
  else{
   const a=map.get(q.activityId);check(a&&a.observer===q.observer&&a.actor===e.actor&&a.status!=='cancelled','activity owner');
   const previousAttempts=records.filter(r=>{const p=r.evidence.request.instrumentAdmission?.praxis;return p?.activityId===q.activityId&&p.cursor<e.cursor;});
   check(previousAttempts.length<a.maxAttempts,'terminal activity');
   check(q.kind==='pause'?a.status==='active':q.kind==='resume'?a.status==='paused':true,'transition');
   a.status=q.kind==='pause'?'paused':q.kind==='resume'?'active':'cancelled';a.updatedTick=q.tick;a.cursor=e.cursor;
  }
 }
 return [...map.values()].map(a=>{
  const attempts=records.filter(r=>r.evidence.request.instrumentAdmission?.praxis?.activityId===a.id).map(r=>({id:r.evidence.request.id,tick:r.evidence.request.tick,status:r.evidence.status,workUJ:r.evidence.prepared?.receipt.workUJ??0,provenance:r.provenance}));
  const spent=attempts.reduce((n,r)=>n+BigInt(r.workUJ),0n);check(spent<=BigInt(a.maxWorkUJ)&&attempts.length<=a.maxAttempts,'activity budget');
  return {...a,status:a.status==='active'&&attempts.length>=a.maxAttempts?'completed':a.status,attempts,spentUJ:Number(spent),remainingUJ:a.maxWorkUJ-Number(spent)};
 });
}
export function permitsPraxis(events,records,q,actor,{historical=false}={}){
 const x=q.instrumentAdmission?.praxis;if(!x)return true;
 if(!id(x.activityId)||!nat(x.cursor)||!nat(x.attempt)||x.cursor===0||x.cursor>events.length||!historical&&x.cursor!==events.length)return false;
 const prefix=events.slice(0,x.cursor),a=praxisState(prefix,records,q.scope).find(a=>a.id===x.activityId);
 if(prefix.at(-1).request.tick>q.tick||prefix.at(-1).request.expectedRevision>q.expectedRevision)return false;
 return !!a&&a.actor===actor&&a.observer===q.observer&&a.status==='active'&&a.updatedTick<=q.tick&&a.attempts.length===x.attempt&&a.attempts.every(r=>r.tick<q.tick)&&q.id==='prx-'+a.id+'-'+x.attempt&&q.plan.budgets[0].maxWorkUJ<=a.remainingUJ;
}
