// SCALABILITAS: explicit budgets and deterministic read-side indexes; no physics approximation.
const check=b=>{if(!b)throw RangeError('SCALABILITAS invalid input');};
const id=x=>typeof x==='string'&&x.length>0&&x.length<=256;
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const cmp=(a,b)=>a<b?-1:a>b?1:0;
const point=p=>{check(Array.isArray(p)&&p.length===3&&Array.from(p).every(Number.isFinite));return [...p];};
export class SpatialIndex{
 #size;#cells=new Map();#rows=new Map();
 constructor(rows,{cellSize=4}={}){
  check(Number.isFinite(cellSize)&&cellSize>0&&Array.isArray(rows)&&rows.length<=1000000);this.#size=cellSize;
  for(const r of rows){check(id(r?.id)&&!this.#rows.has(r.id));const p=point(r.position),key=this.#key(p);this.#rows.set(r.id,p);const a=this.#cells.get(key)??[];a.push(r.id);this.#cells.set(key,a);}
 }
 #coords(p){const a=p.map(x=>Math.floor(x/this.#size));check(a.every(Number.isSafeInteger));return a;}
 #key(p){return this.#coords(p).join(',');}
 within(center,radius){
  const c=point(center);check(Number.isFinite(radius)&&radius>=0);
  const lo=this.#coords(c.map(x=>x-radius)),hi=this.#coords(c.map(x=>x+radius));const cells=hi.reduce((n,x,i)=>n*(x-lo[i]+1),1);
  let candidates=[];
  if(cells>Math.min(100000,this.#cells.size*4+1))candidates=[...this.#rows.keys()];
  else for(let x=lo[0];x<=hi[0];x++)for(let y=lo[1];y<=hi[1];y++)for(let z=lo[2];z<=hi[2];z++)for(const id of this.#cells.get([x,y,z].join(','))??[])candidates.push(id);
  return candidates.filter(id=>Math.hypot(...this.#rows.get(id).map((x,i)=>x-c[i]))<=radius).sort(cmp);
 }
}
export function eventRangeIndex(rows){
 check(Array.isArray(rows)&&rows.length<=1000000);let last=-1;
 const index=Array.from(rows,r=>{check(id(r?.id)&&nat(r.timeQuanta)&&r.timeQuanta>=last);last=r.timeQuanta;return {id:r.id,timeQuanta:r.timeQuanta};});
 check(new Set(index.map(r=>r.id)).size===index.length);
 function lower(t,strict=false){let a=0,b=index.length;while(a<b){const m=(a+b)>>>1;if(index[m].timeQuanta<t||strict&&index[m].timeQuanta===t)a=m+1;else b=m;}return a;}
 return Object.freeze({between(from,to){check(nat(from)&&nat(to)&&from<=to);return index.slice(lower(from),lower(to,true)).map(r=>r.id);}});
}
// Instrumentation is observational: clock failure must never alter provider behavior.
function sampleClock(clock){try{const t=clock();return Number.isFinite(t)?t:null;}catch{return null;}}
function elapsed(clock,start){const end=sampleClock(clock);return start===null||end===null?null:Math.max(0,end-start);}
// Preserve the provider's original method receiver and native result/exception.
export function instrumentPort(port,{clock=()=>performance.now()}={}){
 check(port&&id(port.id)&&typeof port.step==='function'&&typeof clock==='function');
 let calls=0,failures=0,timed=0,totalMs=0,maxMs=0;
 const wrapped={...port,async step(command){calls++;const start=sampleClock(clock);try{return await port.step(command);}catch(e){failures++;throw e;}finally{const ms=elapsed(clock,start);if(ms!==null){timed++;totalMs+=ms;maxMs=Math.max(maxMs,ms);}}}};
 return {port:wrapped,metrics:()=>({provider:port.id,calls,failures,timed,totalMs,maxMs})};
}
// Admission based on exact step counts, never elapsed wall time. Timings are diagnostics only.
export function providerBudget(snapshot,target,limits={}){
 check(snapshot?.version===1&&nat(snapshot.now)&&nat(target)&&target>=snapshot.now&&Array.isArray(snapshot.ports)&&limits&&typeof limits==='object');
 const seen=new Set(),rows=snapshot.ports.map(p=>{check(id(p?.id)&&!seen.has(p.id)&&nat(p.period)&&p.period>0&&nat(p.phase)&&p.phase<p.period&&nat(p.ticks));seen.add(p.id);
 const d=p.phase-snapshot.now%p.period,offset=d>0?d:d+p.period,remaining=target-snapshot.now;
 const steps=remaining<offset?0:1+Math.floor((remaining-offset)/p.period),limit=Object.hasOwn(limits,p.id)?limits[p.id]:Number.MAX_SAFE_INTEGER;
 check(nat(limit));return {provider:p.id,steps,limit,admitted:steps<=limit};});
 check(Object.keys(limits).every(k=>seen.has(k)));
 return {admitted:rows.every(r=>r.admitted),providers:rows};
}
export class MeteredCalendar{
 #calendar;#limits;#busy=false;#clock;#last=null;
 constructor(calendar,{limits={},clock=()=>performance.now()}={}){check(typeof calendar?.snapshot==='function'&&typeof calendar.advanceTo==='function'&&typeof clock==='function');this.#calendar=calendar;this.#limits={...limits};this.#clock=clock;}
 async advanceTo(target){
  check(!this.#busy);const before=this.#calendar.snapshot(),budget=providerBudget(before,target,this.#limits);
  if(!budget.admitted)return {status:'budget-refused',...budget};
  this.#busy=true;const start=sampleClock(this.#clock);
  try{const snapshot=await this.#calendar.advanceTo(target);return {status:'confirmed',snapshot,providers:budget.providers};}
  finally{this.#last={from:before.now,to:target,elapsedMs:elapsed(this.#clock,start)};this.#busy=false;}
 }
 metrics(){return structuredClone(this.#last);}
}
// Only pure, isolated computations may be parallelized. Result ordering follows input identity.
export async function orderedReadBatch(tasks,{concurrency=4}={}){
 check(Array.isArray(tasks)&&tasks.length<=10000&&nat(concurrency)&&concurrency>0&&concurrency<=64);
 const seen=new Set(),rows=Array.from(tasks,t=>{check(id(t?.id)&&typeof t.read==='function'&&!seen.has(t.id));seen.add(t.id);return t;});
 const result=new Array(rows.length);let next=0;
 await Promise.all(Array.from({length:Math.min(concurrency,rows.length)},async()=>{while(next<rows.length){const i=next++,r=rows[i];try{result[i]={id:r.id,status:'fulfilled',value:structuredClone(await r.read())};}catch{result[i]={id:r.id,status:'rejected'};}}}));
 return result;
}
