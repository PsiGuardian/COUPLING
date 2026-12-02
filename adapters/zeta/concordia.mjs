// CONCORDIA candidate: native observations and identity lifecycle, no locomotion solver.
import {Synchronia} from './synchronia.mjs';
const check=b=>{if(!b)throw RangeError('CONCORDIA invalid observation or binding');};
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const copy=x=>structuredClone(x);
const token=x=>typeof x==='string'&&x.length>0&&x.length<=256;
const cmp=(a,b)=>a<b?-1:a>b?1:0;
const vector=x=>Array.isArray(x)&&x.length===3&&x.every(Number.isFinite);
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const bindingKeys=b=>[b.humanId,b.actorId,b.bodyId];
export class Concordia{
 #config;#bindings=[];#retired=[];#last=null;
 constructor(config){
  const s=new Synchronia({...config,bindings:[]}).snapshot();
  this.#config={worldId:s.worldId,physicalScope:s.physicalScope,offsetXZ:s.offsetXZ,toleranceM:s.toleranceM};
 }
 // Native lifecycle attestation: the host supplies explicit bindings. No implicit reuse,
 // no allocation of mechanical bodies, and no inferred death from a missing snapshot row.
 sample(input,{add=[],retire=[]}={}){
  check(input?.observation?.schemaVersion===5&&Array.isArray(add)&&Array.isArray(retire)&&retire.every(token)&&new Set(retire).size===retire.length);
  const old=this.#last,tick=input.representation?.tick,revision=input.observation.revision,time=input.observation.physicalTimeS;
  check(nat(tick)&&nat(revision)&&Number.isFinite(time)&&time>=0);
  if(old){check(tick===old.tick+1&&revision>=old.physicalRevision&&time>=old.physicalTimeS);}
  const live=new Map(input.representation.organisms.map(a=>[a.id,a]));
  check(live.size===input.representation.organisms.length);
  let next=this.#bindings.filter(b=>!retire.includes(b.humanId)),retired=[...this.#retired];
  for(const id of retire){
   const b=this.#bindings.find(x=>x.humanId===id);check(b&&!live.has(id));retired.push(b);
  }
  for(const b of add){
   check(live.get(b?.humanId)?.kind==='human'&&b.actorId&&b.bodyId);
   check(![...next,...retired].some(x=>bindingKeys(x).some((k,i)=>k===bindingKeys(b)[i])));
   next.push(copy(b));
  }
  const sync=new Synchronia({...this.#config,bindings:next}),r=sync.observe(input);
  next=sync.snapshot().bindings;
  // New bindings require actual native membership and available NATURA coordinates.
  for(const b of add)check(r.rows.find(x=>x.humanId===b.humanId)?.status==='aligned-horizontal');
  const previous=new Map((old?.rows??[]).map(x=>[x.humanId,x]));
  const people=live,rows=r.rows.map(b=>{
   const p=people.get(b.humanId)?.body?.position,prior=previous.get(b.humanId);
   const natura=p&&Number.isFinite(p.x)&&Number.isFinite(p.z)?[p.x,p.z]:null;
   const body=b.physicalPositionM,hasPrior=prior&&natura&&prior.naturaXZ&&vector(body)&&vector(prior.physicalPositionM);
   const ecologicalDeltaM=hasPrior?Math.hypot(natura[0]-prior.naturaXZ[0],natura[1]-prior.naturaXZ[1]):null;
   const mechanicalDeltaM=hasPrior?distance(body,prior.physicalPositionM):null;
   if(hasPrior&&revision===old.physicalRevision)check(mechanicalDeltaM===0);
   const horizontalMechanicalDeltaM=hasPrior?Math.hypot(body[0]-prior.physicalPositionM[0],body[2]-prior.physicalPositionM[2]):null;
   let motion='unavailable';
   if(hasPrior&&b.status==='aligned-horizontal'&&prior.status==='aligned-horizontal'){
    const dx=natura[0]-prior.naturaXZ[0]-(body[0]-prior.physicalPositionM[0]),dz=natura[1]-prior.naturaXZ[1]-(body[2]-prior.physicalPositionM[2]);
    motion=Math.hypot(dx,dz)>2*this.#config.toleranceM?'delta-divergent':mechanicalDeltaM===0&&ecologicalDeltaM===0?'stationary':'observed-displacement';
   }
   return {...b,naturaXZ:natura,ecologicalDeltaM,mechanicalDeltaM,horizontalMechanicalDeltaM,motion};
  });
  const result={version:1,tick,physicalRevision:revision,physicalTimeS:time,rows};
  this.#bindings=next;this.#retired=retired.sort((a,b)=>cmp(a.humanId,b.humanId));this.#last=copy(result);return result;
 }
 checkpoint(){return copy({version:1,config:this.#config,bindings:this.#bindings,retired:this.#retired,last:this.#last});}
 static restore(s){
  check(s?.version===1&&Array.isArray(s.bindings)&&Array.isArray(s.retired));
  const c=new Concordia(s.config);
  new Synchronia({...s.config,bindings:[...s.bindings,...s.retired]});
  c.#bindings=copy(s.bindings);c.#retired=copy(s.retired);
  if(s.last!==null){
   check(s.last?.version===1&&nat(s.last.tick)&&nat(s.last.physicalRevision)&&Number.isFinite(s.last.physicalTimeS)&&s.last.physicalTimeS>=0&&Array.isArray(s.last.rows)&&s.last.rows.length===s.bindings.length);
   for(const b of s.bindings){
    const r=s.last.rows.find(x=>x.humanId===b.humanId);check(r&&r.actorId===b.actorId&&r.bodyId===b.bodyId&&['aligned-horizontal','divergent','unavailable'].includes(r.status)&&(r.naturaXZ===null||Array.isArray(r.naturaXZ)&&r.naturaXZ.length===2&&r.naturaXZ.every(Number.isFinite))&&(r.physicalPositionM===null||vector(r.physicalPositionM)));
   }
   c.#last=copy(s.last);
  }else check(s.bindings.length===0&&s.retired.length===0);
  return c;
 }
}
// A readiness report can never authorize a gesture; only HYDROS native admission can.
// Accept already chosen native commands from a trusted host. Bind actor identity and
// expected revision, reject stale samples. Do not derive contact indices or force.
export function checkGestureContext(sample,agreement,command,observation){
 check(sample?.version===1&&nat(sample.tick)&&nat(sample.physicalRevision)&&Array.isArray(sample.rows)&&observation?.schemaVersion===5&&nat(observation.revision));
 check(agreement?.status==='accepted'&&agreement.request&&agreement.responseTick===agreement.request.tick+1&&nat(agreement.responseTick)&&sample.tick>=agreement.responseTick+1&&sample.tick<=agreement.responseTick+8);
 const r=agreement.request,participants=[r.requester,r.recipient];check(participants.every(token)&&new Set(participants).size===2);
 if(observation.revision!==sample.physicalRevision||command?.expectedRevision!==sample.physicalRevision)return {status:'blocked',reason:'stale-revision'};
 const rows=participants.map(id=>sample.rows.find(x=>x.humanId===id));if(rows.some(x=>x?.status!=='aligned-horizontal'))return {status:'blocked',reason:'alignment'};
 const row=rows.find(x=>x.actorId===command.actor);if(!row)return {status:'blocked',reason:'participant-identity'};
 if(command.kind!=='constrain')return {status:'blocked',reason:'unsupported-gesture'};
 // The present agreement only carries an operation label. It has no target body
 // or physical step. Fail closed: no permission may be derived from this accord.
 return {status:'blocked',reason:'unbound-material-contribution'};
}
