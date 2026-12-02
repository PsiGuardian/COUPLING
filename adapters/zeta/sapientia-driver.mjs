// SAPIENTIA: orchestration of the local cognitive/material barrier; no solver or policy.
import {dispatchAgency,recoverAgency} from './material-agency.mjs';
const check=b=>{if(!b)throw Error('SAPIENTIA host cycle');};
const copy=structuredClone;
class MissingObservation extends Error{}
function checkedMeasure(measure,objective,input){
 const signals=measure(copy({...input,objective}));if(signals===null)return null;
 check(Array.isArray(signals)&&signals.length<=16);
 const amount=signals.find(s=>s?.name==='amount'&&s.unit===input.action.unit),metric=signals.find(s=>s?.name===objective.metric&&s.unit===objective.unit);
 return amount&&amount.sigma===0&&amount.value===input.action.amount&&metric&&Number.isFinite(metric.value)&&Number.isFinite(metric.sigma)&&metric.sigma>=0?signals:null;
}
export class SapientiaDriver{
 #runtime;#session;#read;#bind;#measure;#busy=false;
 constructor(runtime,session,{readLocal,bind,measure}){
  check(typeof runtime?.advance==='function'&&typeof runtime.submitPrepared==='function'&&typeof runtime.recoverPrepared==='function'&&typeof session?.sapientRound==='function'&&typeof session.advanceSapience==='function'&&typeof session.pendingMaterialAgencies==='function'&&[readLocal,bind,measure].every(x=>typeof x==='function'));
  this.#runtime=runtime;this.#session=session;this.#read=readLocal;this.#bind=bind;this.#measure=measure;
 }
 async cycle(){
  check(!this.#busy);this.#busy=true;const r=this.#runtime,s=this.#session,report={settlements:[],dispatches:[]};
  try{
   const before=await r.advance(()=>{s.capture();return {tick:s.publicView().tick,agencies:s.pendingMaterialAgencies()};});report.tick=before.tick;
   for(const {observer,objective,intent} of before.agencies){
    if(intent.kind!=='material')continue;
    if(intent.dispatch!=='confirmed')await recoverAgency(r,s,objective,observer,{onAbsent:p=>{
      if(p.dispatch==='proposed'&&s.publicView().tick>p.tick)report.settlements.push({observer,subject:p.subject,...s.discardUndispatchedMaterial(observer,objective,p.sequence)});
    }});
    await r.advance(()=>{
     const p=s.materialPending(observer,objective);if(!p||p.dispatch!=='confirmed'||p.kind!=='material')return;
     const tick=s.publicView().tick;if(tick<=p.tick)return;
     const h=s.privateHistory(observer),first=h?.rows.find(x=>x.id===p.subject+':action');
     if(tick-p.tick>32){report.settlements.push({observer,subject:p.subject,...s.closeUnobservedMaterial(observer,objective,p.sequence)});return;}
     if(!first||first.tick>=tick)return;
     const last=s.captureMaterialObservation(observer,objective,p.sequence,'outcome',x=>checkedMeasure(this.#measure,objective,x));
     if(last)report.settlements.push({observer,subject:p.subject,...s.materialOutcome(observer,objective,{action:p.action,actionId:first.id,outcomeId:last.id})});
    });
   }
   const round=await r.advance(()=>s.sapientRound(this.#read));report.decisions=copy(round.decisions);
   for(const d of round.decisions){
    const p=d.intent;if(!d.objective||!p||p.kind!=='material'||p.dispatch!=='proposed'||p.tick!==round.tick||d.vitalPriority)continue;
    try{
     const result=await dispatchAgency(r,s,d.objective,d.observer,i=>{
      const first=s.captureMaterialObservation(d.observer,d.objective,i.sequence,'action',x=>checkedMeasure(this.#measure,d.objective,x));
      if(!first)throw new MissingObservation();
      return this.#bind(copy(i),copy(d.objective));
     });
     report.dispatches.push({observer:d.observer,subject:p.subject,status:result.status});
    }catch(e){if(!(e instanceof MissingObservation))throw e;report.dispatches.push({observer:d.observer,subject:p.subject,status:'deferred-unobserved'});}
   }
   const after=await r.advance(()=>s.advanceSapience());check(after.tick===round.tick+1);return {...report,nextTick:after.tick};
  }finally{this.#busy=false;}
 }
}
