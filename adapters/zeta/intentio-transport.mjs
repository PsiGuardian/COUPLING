// INTENTIO transport candidate. The injected ZETA codec owns offer semantics.
const check=b=>{if(!b)throw RangeError('INTENTIO transport invalid state');};
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const copy=x=>structuredClone(x);
const cmp=(a,b)=>a<b?-1:a>b?1:0;
const human=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,95}:human:[1-9][0-9]*$/.test(x);
const n=x=>Number(x.split(':').at(-1));
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const terminal=e=>['declined','expired','withdrawn'].includes(e.status);
const present=(rs,a,tick,observer)=>rs.some(r=>r.observer===observer&&r.subject===a&&r.tick===tick&&r.kind==='social-presence'&&r.signals?.some(s=>s.name==='performer-id'&&s.unit==='native-id'&&s.value===n(a)&&s.sigma===0));
const ack=(o,tick,status,channel)=>({id:o.id+':reply',observer:o.requester,subject:o.id,kind:channel+'-reply:'+status,tick,signals:[{name:'performer-id',unit:'native-id',value:n(o.recipient),sigma:0}]});
export class IntentioTransport{
 #codec;#channel;#last=-1;#rows=new Map();
 constructor({normalizeIntentio,intentioEvent,channel='intentio'}){check(typeof normalizeIntentio==='function'&&typeof intentioEvent==='function'&&['intentio','configuratio'].includes(channel));this.#codec={normalizeIntentio,intentioEvent,channel};this.#channel=channel;}
 sensor(base,{limit=64}={}){
  check(typeof base==='function'&&nat(limit)&&limit>0&&limit<=4096);
  return input=>{
   const {observer,tick}=input,rs=base(copy(input));check(human(observer)&&nat(tick)&&Array.isArray(rs)&&rs.length<=limit);
   check(rs.every(r=>typeof r?.kind==='string'&&!(this.#channel==='intentio'?r.kind.startsWith('intentio-'):r.kind==='configuratio-offer'||r.kind.startsWith('configuratio-reply:'))&&typeof r.id==='string'&&!r.id.startsWith(this.#channel+':')&&typeof r.subject==='string'&&!r.subject.startsWith(this.#channel+':')));
   const messages=[];
   for(const e of this.#rows.values()){
    const o=e.offer;
    if(e.status==='offered'&&observer===o.recipient&&tick===o.tick+1&&present(rs,o.requester,tick,observer))messages.push(this.#codec.intentioEvent(o,tick));
    if(['accepted','declined'].includes(e.status)&&observer===o.requester&&tick===o.tick+2&&present(rs,o.recipient,tick,observer))messages.push(ack(o,tick,e.status,this.#channel));
   }
   return [...copy(rs),...messages.sort((a,b)=>cmp(a.id,b.id)).slice(0,limit-rs.length)];
  };
 }
 // Run under UNIVERSALIS barrier once per tick, instead of the legacy SOCIETAS round.
 // Native session owns every proposal, reply and review; no host-generated consent.
 round(session,readLocal,{excluded=[],reserved=[]}={}){
  check(Array.isArray(excluded)&&excluded.length<=4096&&excluded.every(human));const external=new Set(excluded);check(Array.isArray(reserved)&&reserved.length<=4096&&reserved.every(human));
  check(typeof session?.capture==='function'&&typeof session.privateHistory==='function'&&typeof session.intentioProposal==='function'&&typeof session.intentioResponses==='function'&&typeof session.intentioReview==='function'&&typeof readLocal==='function');
  session.capture();const v=session.publicView(),tick=v.tick;check(nat(tick)&&tick>this.#last&&Array.isArray(v.individuals)&&v.individuals.every(a=>human(a.id)));
  const live=new Set(v.individuals.map(a=>a.id));check(live.size===v.individuals.length);
  const next=new Map([...this.#rows].map(([k,e])=>[k,copy(e)])),changed=[],frames=new Map();
  const local=id=>{if(!frames.has(id)){const f=readLocal({observer:id,tick});check(f===null||Array.isArray(f));frames.set(id,f??[]);}return frames.get(id);};
  const update=(e,status,reason)=>{if(e.status===status&&e.reason===reason)return;e.status=status;e.reason=reason;e.changedTick=tick;changed.push(copy(e));};
  for(const [k,e] of next){
   const o=e.offer;
   if(terminal(e)){if(tick-e.changedTick>9)next.delete(k);continue;}
   check(!external.has(o.requester)&&!external.has(o.recipient));
   if(!live.has(o.requester)||!live.has(o.recipient)){update(e,'withdrawn','participant-absent');continue;}
   if(tick>o.tick+9||e.status==='offered'&&tick>o.tick+1||e.status==='accepted'&&tick>o.tick+2){update(e,'expired','window');continue;}
   if(e.status==='accepted'&&tick===o.tick+2){
    const hist=session.privateHistory(o.requester),expected=ack(o,tick,'accepted',this.#channel);
    if(!hist?.rows?.some(r=>same(r,expected))){update(e,'expired','reply-not-observed');continue;}
    e.acknowledgedTick=tick;
   }
   if(e.acknowledgedTick!==null){
    const a=session.intentioReview(o.requester,copy(o),local(o.requester)),b=session.intentioReview(o.recipient,copy(o),local(o.recipient));
    for(const [r,id] of [[a,o.requester],[b,o.recipient]])check(r?.id===o.id&&r.observer===id&&r.tick===tick&&['continue-hypothesis','suspend','withdraw'].includes(r.status));
    const stop=[a,b].find(r=>r.status==='withdraw'),pause=[a,b].find(r=>r.status==='suspend');
    if(stop)update(e,'withdrawn',stop.reason);else if(pause)update(e,'suspended',pause.reason);else update(e,'active',null);
   }
  }
  for(const e of next.values()){
   const o=e.offer;if(e.status!=='offered'||tick!==o.tick+1)continue;
   const replies=session.intentioResponses(o.recipient,local(o.recipient));check(Array.isArray(replies));
   const reply=replies.find(r=>same(this.#codec.normalizeIntentio(r.offer),o));
   if(!reply){update(e,'expired','offer-not-observed');continue;}
   check(['accepted','declined'].includes(reply.status));e.responseTick=tick;
   update(e,reply.status,reply.status==='declined'?reply.reason:null);
  }
  const busy=new Set([...external,...reserved]);for(const e of next.values())if(!terminal(e)){busy.add(e.offer.requester);busy.add(e.offer.recipient);}
  for(const id of [...live].sort(cmp)){
   if(busy.has(id)||next.size>=4096)continue;
   const p=session.intentioProposal(id,local(id));if(p?.status!=='proposed')continue;
   const o=this.#codec.normalizeIntentio(p.offer);check(o.requester===id&&o.tick===tick&&o.id.startsWith(this.#channel+':'));
   if(!live.has(o.recipient)||busy.has(o.recipient)||next.has(o.id))continue;
   const e={offer:o,status:'offered',changedTick:tick,reason:null,responseTick:null,acknowledgedTick:null};next.set(o.id,e);busy.add(id);busy.add(o.recipient);changed.push(copy(e));
  }
  this.#rows=next;this.#last=tick;return {tick,changed};
 }
 checkpoint(){return {version:1,...(this.#channel==='intentio'?{}:{channel:this.#channel}),lastRound:this.#last,rows:[...this.#rows.values()].map(copy)};}
 static restore(s,barrier,codec){
  check(s?.version===1&&nat(barrier)&&(s.lastRound===-1||nat(s.lastRound)&&s.lastRound<=barrier)&&Array.isArray(s.rows)&&s.rows.length<=4096);
  const t=new IntentioTransport(codec),busy=new Set();check((s.channel??'intentio')===t.#channel);t.#last=s.lastRound;
  for(const raw of s.rows){
   const o=t.#codec.normalizeIntentio(raw.offer),e={offer:o,status:raw.status,changedTick:raw.changedTick,reason:raw.reason,responseTick:raw.responseTick,acknowledgedTick:raw.acknowledgedTick};
   check(o.id.startsWith(t.#channel+':')&&!t.#rows.has(o.id)&&o.tick<=e.changedTick&&nat(e.changedTick)&&e.changedTick<=s.lastRound&&['offered','accepted','declined','active','suspended','withdrawn','expired'].includes(e.status));
   check(e.reason===null||typeof e.reason==='string'&&e.reason.length>0&&e.reason.length<=96);
   check(e.responseTick===null||e.responseTick===o.tick+1&&e.responseTick<=e.changedTick);
   check(e.acknowledgedTick===null||e.responseTick!==null&&e.acknowledgedTick===o.tick+2&&e.acknowledgedTick<=e.changedTick);
   if(e.status==='offered')check(e.changedTick===o.tick&&e.responseTick===null&&e.reason===null);
   if(['accepted','declined'].includes(e.status))check(e.changedTick===o.tick+1&&e.responseTick===e.changedTick&&e.acknowledgedTick===null);
   if(['active','suspended'].includes(e.status))check(e.acknowledgedTick!==null);
   if(!terminal(e)){check(!busy.has(o.requester)&&!busy.has(o.recipient));busy.add(o.requester);busy.add(o.recipient);}
   t.#rows.set(o.id,e);
  }return t;
 }
 checkpointPort(){return {id:this.#channel+'-transport',version:'1.0.0',capture:()=>this.checkpoint(),validate:(s,b)=>{try{IntentioTransport.restore(s,b,this.#codec);return true;}catch{return false;}},restore:(s,_deps,b)=>IntentioTransport.restore(s,b,this.#codec)};}
}
