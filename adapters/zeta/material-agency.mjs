// Correlate a private ZETA intent with a durable native transaction. No cognitive or physical solver.
import {createHash} from 'node:crypto';
import {canonicalIntent} from '../../src/intent-ledger.mjs';
const check=b=>{if(!b)throw Error('INTELLIGENTIA agency binding');};
const id=x=>typeof x==='string'&&x.length>0&&x.length<=256;
const nat=x=>Number.isSafeInteger(x)&&x>=0;
export function agencyTransactionId(p){check(id(p?.observer)&&nat(p.sequence)&&p.sequence>0&&/^agency:[1-9][0-9]*:[1-9][0-9]*$/.test(p.subject)&&p.subject.endsWith(':'+p.sequence));return 'agency:'+createHash('sha256').update(JSON.stringify([p.observer,p.subject])).digest('hex');}
function current(session,objective,observer){const p=session.materialPending(observer,objective);check(p&&p.observer===observer);return p;}
function correlation(i,p){check(i.id===agencyTransactionId(p)&&i.actor.key===p.observer&&i.tick===p.tick);}
export function dispatchAgency(runtime,session,objective,observer,bind){
 check(typeof bind==='function');
 return runtime.submitPrepared(()=>{
  const p=current(session,objective,observer);check(p.dispatch==='proposed'&&session.publicView().tick===p.tick);
  const bound=bind(structuredClone(p));if(bound===null)return null;const i=canonicalIntent({...bound,id:agencyTransactionId(p)});correlation(i,p);return i;
 },(r,i)=>{const p=current(session,objective,observer);correlation(i,p);session.materialDispatch(observer,objective,p.sequence,r.status);});
}
export function recoverAgency(runtime,session,objective,observer,{onAbsent=()=>{}}={}){check(typeof onAbsent==='function');
 return runtime.recoverPrepared(()=>agencyTransactionId(current(session,objective,observer)),(r,i)=>{
  const p=current(session,objective,observer);correlation(i,p);session.materialDispatch(observer,objective,p.sequence,r.status);
 },id=>{const p=current(session,objective,observer);check(agencyTransactionId(p)===id);return onAbsent(structuredClone(p));});
}
