// COOPERATIO v1: trusted host transport, not a cognitive policy or physical executor.
const check=b=>{if(!b)throw RangeError('COOPERATIO invalid transport state');};
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const op=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,95}$/.test(x);
const actor=x=>typeof x==='string'?x.match(/^([A-Za-z0-9][A-Za-z0-9_.:-]{0,95}):human:([1-9][0-9]*)$/):null;
const num=x=>Number(actor(x)?.[2]);
const cmp=(a,b)=>a<b?-1:a>b?1:0;
const copy=x=>structuredClone(x);
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join('|')===[...keys].sort().join('|');
const lifespan=8,maxRows=4096;
function request(r){
 check(exact(r,['id','requester','recipient','operation','tick'])&&actor(r.requester)&&actor(r.recipient)&&actor(r.requester)[1]===actor(r.recipient)[1]&&r.requester!==r.recipient&&Number.isSafeInteger(num(r.requester))&&Number.isSafeInteger(num(r.recipient))&&op(r.operation)&&nat(r.tick)&&r.tick<=Number.MAX_SAFE_INTEGER-lifespan-2);
 check(r.id==='societas:'+r.tick+':'+num(r.requester)+':'+num(r.recipient)+':'+r.operation);
 return copy(r);
}
const terminal=r=>['declined','expired','withdrawn'].includes(r.status);
function row(raw,barrier){
 check(exact(raw,['request','status','changedTick','reason','responseTick'])&&nat(raw.changedTick)&&raw.changedTick<=barrier);
 const r=request(raw.request),s=raw.status,t=raw.changedTick;
 check(r.tick<=t&&['offered','accepted','declined','expired','withdrawn'].includes(s));
 check(raw.reason===null||typeof raw.reason==='string'&&raw.reason.length>0&&raw.reason.length<=96);
 check(raw.responseTick===null||raw.responseTick===r.tick+1&&raw.responseTick<=t);
 if(s==='offered')check(t===r.tick&&raw.reason===null&&raw.responseTick===null);
 if(s==='accepted')check(t===r.tick+1&&raw.reason===null&&raw.responseTick===t);
 if(s==='declined')check(t===r.tick+1&&raw.reason!==null&&raw.responseTick===t);
 if(s==='withdrawn')check(raw.reason==='participant-withdrawn'||raw.reason==='participant-absent');
 if(s==='expired')check(raw.reason==='delivery-window'||raw.reason==='agreement-window');
 return {request:r,status:s,changedTick:t,reason:raw.reason,responseTick:raw.responseTick};
}
function present(rows,observer,other,tick){
 return rows.some(r=>r?.observer===observer&&r.tick===tick&&r.kind==='social-presence'&&r.subject===other&&r.signals?.some(s=>s.name==='performer-id'&&s.unit==='native-id'&&s.sigma===0&&s.value===num(other)));
}
function message(r,observer,tick,kind,performer){
 return {id:r.id+':'+kind,observer,subject:r.id,kind,tick,signals:[{name:'performer-id',unit:'native-id',value:num(performer),sigma:0}]};
}
export class CooperatioTransport{
 #rows=new Map();#last=-1;
 // Reserve the message namespace: base sensors cannot forge delivered cooperation messages.
 sensor(base,{limit=64}={}){
  check(typeof base==='function'&&nat(limit)&&limit>0&&limit<=4096);
  return input=>{
   const {observer,tick}=input;check(actor(observer)&&nat(tick));const rows=base(copy(input));
   check(Array.isArray(rows)&&rows.length<=limit);
   check(rows.every(r=>typeof r?.kind==='string'&&!r.kind.startsWith('cooperation-')&&typeof r.subject==='string'&&!r.subject.startsWith('societas:')&&typeof r.id==='string'&&!r.id.startsWith('societas:')));
   const messages=[];
   for(const e of this.#rows.values()){
    const r=e.request;
    if(e.status==='offered'&&r.recipient===observer&&tick===r.tick+1&&present(rows,observer,r.requester,tick))messages.push(message(r,observer,tick,'cooperation-request:'+r.operation,r.requester));
    if(['accepted','declined'].includes(e.status)&&r.requester===observer&&tick===r.tick+2&&present(rows,observer,r.recipient,tick))messages.push(message(r,observer,tick,'cooperation-response:'+e.status,r.recipient));
   }
   messages.sort((a,b)=>cmp(a.id,b.id));return [...copy(rows),...messages.slice(0,limit-rows.length)];
  };
 }
 // Call exactly once at the native barrier, through UniversalRuntime.advance.
 // All proposals/responses are obtained from the native session; no host-supplied consent.
 round(session,readLocal){
  check(typeof session?.capture==='function'&&typeof session.cooperationProposal==='function'&&typeof session.cooperationResponses==='function'&&typeof readLocal==='function');
  session.capture();const view=session.publicView(),tick=view.tick;
  check(nat(tick)&&tick>this.#last&&Array.isArray(view.individuals)&&view.individuals.every(a=>actor(a.id)));
  const live=new Set(view.individuals.map(a=>a.id));check(live.size===view.individuals.length);
  const next=new Map([...this.#rows].map(([k,v])=>[k,copy(v)]));
  const changed=[],update=(e,status,reason,responseTick=e.responseTick)=>{e.status=status;e.reason=reason;e.changedTick=tick;e.responseTick=responseTick;changed.push(copy(e));};
  for(const [k,e] of next){
   const r=e.request;
   if(terminal(e)){if(tick-e.changedTick>lifespan)next.delete(k);continue;}
   if(!live.has(r.requester)||!live.has(r.recipient)){update(e,'withdrawn','participant-absent');continue;}
   if(e.status==='offered'&&tick>r.tick+1){update(e,'expired','delivery-window');continue;}
   if(e.status==='accepted'&&tick>r.tick+1+lifespan)update(e,'expired','agreement-window');
  }
  const occupied=new Set();
  for(const e of next.values())if(e.status==='accepted'){occupied.add(e.request.requester);occupied.add(e.request.recipient);}
  for(const observer of [...live].sort(cmp)){
   const replies=session.cooperationResponses(observer);check(Array.isArray(replies));
   for(const response of replies){
    const r=request(response.request),e=next.get(r.id);
    // A native response without an actual matching transported request is ignored.
    if(!e||e.status!=='offered'||r.recipient!==observer||tick!==r.tick+1||JSON.stringify(e.request)!==JSON.stringify(r))continue;
    check(['accepted','declined'].includes(response.status));
    if(response.status==='accepted'&&!occupied.has(r.requester)&&!occupied.has(r.recipient)){
     update(e,'accepted',null,tick);occupied.add(r.requester);occupied.add(r.recipient);
    }else if(response.status==='declined'){
     check(typeof response.reason==='string'&&response.reason.length>0&&response.reason.length<=96);update(e,'declined',response.reason,tick);
    } // A conflicting acceptance is not rewritten into a cognitive refusal.
   }
  }
  // An undelivered/unanswered request closes at the following barrier, without inferred refusal.
  for(const e of next.values())if(e.status==='offered'&&tick===e.request.tick+1)update(e,'expired','delivery-window');
  const active=new Set(occupied);
  for(const e of next.values())if(e.status==='offered'){active.add(e.request.requester);active.add(e.request.recipient);}
  for(const observer of [...live].sort(cmp)){
   if(active.has(observer))continue;
   const frames=readLocal({observer,tick});if(frames===null)continue;
   const result=session.cooperationProposal(observer,frames);if(result?.status!=='proposed')continue;
   const r=request(result.request);check(r.requester===observer&&r.tick===tick);
   if(!live.has(r.recipient)||active.has(r.recipient)||next.has(r.id)||next.size>=maxRows)continue;
   const e={request:r,status:'offered',changedTick:tick,reason:null,responseTick:null};
   next.set(r.id,e);active.add(observer);active.add(r.recipient);changed.push(copy(e));
  }
  this.#rows=next;this.#last=tick;return {tick,changed};
 }
 // An explicitly authenticated participant can cancel an offer/accord; no physical rollback.
 withdraw(id,participant,tick){
  check(nat(tick)&&tick>=this.#last);const e=this.#rows.get(id);
  if(!e||terminal(e)||![e.request.requester,e.request.recipient].includes(participant))return false;
  e.status='withdrawn';e.reason='participant-withdrawn';e.changedTick=tick;return true;
 }
 checkpoint(){return {version:1,lastRound:this.#last,rows:[...this.#rows.values()].map(copy)};}
 static restore(s,barrier){
  check(nat(barrier)&&exact(s,['version','lastRound','rows'])&&s.version===1&&(s.lastRound===-1||nat(s.lastRound)&&s.lastRound<=barrier)&&Array.isArray(s.rows)&&s.rows.length<=maxRows);
  const t=new CooperatioTransport(),occupied=new Set();t.#last=s.lastRound;
  for(const raw of s.rows){const e=row(raw,barrier),r=e.request;check(r.tick<=s.lastRound&&!t.#rows.has(r.id));
   if(!terminal(e)){check(!occupied.has(r.requester)&&!occupied.has(r.recipient));occupied.add(r.requester);occupied.add(r.recipient);}
   t.#rows.set(r.id,e);
  }
  return t;
 }
 checkpointPort(){return {id:'cooperatio-transport',version:'1.0.0',capture:()=>this.checkpoint(),validate:(s,b)=>{try{CooperatioTransport.restore(s,b);return true;}catch{return false;}},restore:(s,_deps,b)=>CooperatioTransport.restore(s,b)};}
}
