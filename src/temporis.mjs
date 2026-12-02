// TEMPORIS: deterministic integer-time scheduling. No physics integration or implicit time conversion.
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const pos=x=>nat(x)&&x>0;
const token=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,95}$/.test(x);
const check=b=>{if(!b)throw new RangeError('TEMPORIS invalid schedule');};
const compare=(a,b)=>a<b?-1:a>b?1:0;
function spec(x){check(token(x?.id)&&pos(x.period)&&nat(x.phase)&&x.phase<x.period&&nat(x.order));return {id:x.id,period:x.period,phase:x.phase,order:x.order};}
function nextAfter(t,p){const delta=p.phase-t%p.period;const offset=delta>0?delta:delta+p.period;return offset>Number.MAX_SAFE_INTEGER-t?Infinity:t+offset;}
export class Temporis {
 #now=0;#ports;#counts=new Map();#failed=false;#busy=false;#quantum;#budget;
 constructor({quantumNs,ports,budget=100000}){
  check(pos(quantumNs)&&pos(budget)&&Array.isArray(ports)&&ports.length>0&&ports.length<=256);
  this.#quantum=quantumNs;this.#budget=budget;
  this.#ports=Array.from(ports,p=>{check(typeof p?.step==='function');return {...spec(p),step:p.step};}).sort((a,b)=>a.order-b.order||compare(a.id,b.id));
  check(new Set(this.#ports.map(p=>p.id)).size===this.#ports.length);
  for(const p of this.#ports){check(pos(p.period*quantumNs));this.#counts.set(p.id,0);}
 }
 get now(){return this.#now;}
 get failed(){return this.#failed;}
 async advanceTo(target){
  check(!this.#failed&&!this.#busy&&nat(target)&&target>=this.#now&&nat(target*this.#quantum));
  const jobs=this.#ports.reduce((n,p)=>{const first=nextAfter(this.#now,p);return n+(target<first?0:1+Math.floor((target-first)/p.period));},0);
  check(jobs<=this.#budget);this.#busy=true;
  try{
   while(this.#now<target){
    const due=this.#ports.map(p=>({p,t:nextAfter(this.#now,p)}));const t=Math.min(...due.map(x=>x.t));if(t>target)break;
    for(const {p,t:at} of due){if(at!==t)continue;const count=this.#counts.get(p.id)+1;
     const command={provider:p.id,tick:count,timeQuanta:t,elapsedNs:(count===1?t:p.period)*this.#quantum,timeNs:t*this.#quantum};
     const r=await p.step({...command});
     if(r?.status!=='confirmed'||r.provider!==p.id||r.tick!==count||r.timeQuanta!==t)throw Error('TEMPORIS unconfirmed provider step: '+p.id);
     this.#counts.set(p.id,count);
    }
    this.#now=t;
   }
   this.#now=target;return this.#snapshot();
  }catch(e){this.#failed=true;throw e;}finally{this.#busy=false;}
 }
 snapshot(){check(!this.#failed&&!this.#busy);return this.#snapshot();}
 #snapshot(){return {version:1,quantumNs:this.#quantum,budget:this.#budget,now:this.#now,ports:this.#ports.map(p=>({id:p.id,period:p.period,phase:p.phase,order:p.order,ticks:this.#counts.get(p.id)}))};}
 static restore(s,ports){check(s?.version===1&&nat(s.now)&&Array.isArray(s.ports)&&Array.isArray(ports));const c=new Temporis({quantumNs:s.quantumNs,budget:s.budget,ports});check(nat(s.now*s.quantumNs)&&s.ports.length===c.#ports.length);
  for(let i=0;i<c.#ports.length;i++){const p=c.#ports[i],r=s.ports[i],first=nextAfter(0,p);const ticks=s.now<first?0:1+Math.floor((s.now-first)/p.period);check(JSON.stringify(spec(r))===JSON.stringify(spec(p))&&r.ticks===ticks);c.#counts.set(p.id,ticks);}c.#now=s.now;return c;
 }
}
// Pure pacing conversion. Never changes solver dt or skips scheduled steps.
export function acceleratedTarget(now,wallQuanta,numerator,denominator,remainder=0){
 check(nat(now)&&nat(wallQuanta)&&pos(numerator)&&pos(denominator)&&nat(remainder)&&remainder<denominator);
 const n=BigInt(wallQuanta)*BigInt(numerator)+BigInt(remainder),d=BigInt(denominator),t=BigInt(now)+n/d;check(t<=BigInt(Number.MAX_SAFE_INTEGER));
 return {target:Number(t),remainder:Number(n%d)};
}

// Check the source timestamp against an already confirmed scheduler snapshot.
export function temporalObservation(snapshot,stamp,maxAgeQuanta){
 check(snapshot?.version===1&&nat(snapshot.now)&&Array.isArray(snapshot.ports)&&token(stamp?.provider)&&pos(stamp.tick)&&nat(stamp.timeQuanta)&&nat(maxAgeQuanta));
 const p=snapshot.ports.find(x=>x.id===stamp.provider);if(!p)return {status:'refused',reason:'unknown-provider'};
 if(stamp.timeQuanta>snapshot.now||stamp.tick>p.ticks)return {status:'refused',reason:'future'};
 const expected=BigInt(nextAfter(0,spec(p)))+BigInt(stamp.tick-1)*BigInt(p.period);
 if(expected!==BigInt(stamp.timeQuanta))return {status:'refused',reason:'misaligned'};
 if(snapshot.now-stamp.timeQuanta>maxAgeQuanta)return {status:'refused',reason:'stale'};
 return {status:'accepted',provider:stamp.provider,tick:stamp.tick,timeQuanta:stamp.timeQuanta};
}
