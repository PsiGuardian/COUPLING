// Candidate envelope; host must publish using a single durable CAS.
// No native revision rewriting and no second physical writer.
import {validateMotusBundle,prepareMotusTick} from '../zeta/motus-bundle.mjs';
const cp=structuredClone;
const check=(x,m)=>{if(!x)throw Error('SYNCHRONIA: '+m);};
const canonical=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(canonical).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}';
const eq=(a,b)=>canonical(a)===canonical(b);
export function connectSynchronia(concordia,deps){
 function validateCore(c){
  check(c?.version===1&&Number.isSafeInteger(c.sequence)&&c.sequence>=0&&!Object.hasOwn(c,'history'),'core envelope');
  validateMotusBundle(c.motus,deps);concordia.validate(c.registry,c.motus);
  for(const r of c.registry.rows)check(c.motus.bindings.some(b=>b.organismId===r.organismId&&b.actorId===r.actorId&&b.bodyId===r.bodyId),'registry binding missing');
  return true;
 }
 function validate(c){
  check(Array.isArray(c?.history)&&c.history.length===c.sequence&&c.sequence<=1024,'envelope');
  const {history,...core}=c;validateCore(core);
  const seen=new Set();
  for(let i=0;i<c.history.length;i++){const e=c.history[i];check(typeof e.request?.id==='string'&&e.request.id.length>0&&e.request.expectedSequence===i&&!seen.has(e.request.id)&&e.result?.sequence===i+1,'history');seen.add(e.request.id);}
  for(const r of c.registry.rows)check(c.motus.bindings.some(b=>b.organismId===r.organismId&&b.actorId===r.actorId&&b.bodyId===r.bodyId),'registry binding missing');
  return true;
 }
 function initialCore(motus){const c={version:1,sequence:0,motus:cp(motus),registry:concordia.initial(motus)};validateCore(c);return c;}
 function initial(motus){return {...initialCore(motus),history:[]};}
 function prepare(c,request){
  validate(c);check(typeof request?.id==='string'&&request.id.length>0&&request.id.length<=256,'request id');
  const old=c.history.find(e=>e.request.id===request.id);
  if(old){check(eq(old.request,request),'request conflict');return cp({retry:true,checkpoint:c,result:old.result});}
  check(request.expectedSequence===c.sequence&&c.sequence<1024,'stale or exhausted sequence');
  const {history,...core}=c;const staged=prepareCore(core,request),n={...staged.core,history:[...cp(history),{request:cp(request),result:cp(staged.result)}]};validate(n);
  return cp({retry:false,checkpoint:n,result:staged.result});
 }
 function prepareCore(c,request){
  validateCore(c);check(typeof request?.id==='string'&&request.id.length>0&&request.id.length<=256&&request.expectedSequence===c.sequence&&c.sequence<Number.MAX_SAFE_INTEGER,'core request');
  const n=cp(c),a=request.action;let result;
  if(a?.kind==='adopt-founder'){
   n.registry=concordia.adopt(c.registry,c.motus,a);
   const binding={organismId:a.organismId,actorId:a.actorId,bodyId:a.bodyId};
   if(!n.motus.bindings.some(b=>b.organismId===a.organismId))n.motus.bindings.push(binding);
   const live=new Set(n.motus.biological.previousRepresentation.organisms.map(r=>r.id)),bound=new Set(n.motus.bindings.map(b=>b.organismId));
   n.motus.lifecyclePending=[...new Set([...live,...bound])].filter(id=>live.has(id)!==bound.has(id)).sort();
   result={status:'founder-associated',organismId:a.organismId};
  }else if(a?.kind==='tick'){
   const staged=prepareMotusTick(c.motus,deps,a.command??null);n.motus=staged.checkpoint;result={status:'tick-prepared',tick:n.motus.tick,revision:n.motus.revision};
  }else check(false,'unsupported action; native admission barrier not available');
  n.sequence++;result={...result,sequence:n.sequence};validateCore(n);
  return cp({core:n,result});
 }
 return Object.freeze({version:1,initial,validate,prepare,initialCore,validateCore,prepareCore});
}
