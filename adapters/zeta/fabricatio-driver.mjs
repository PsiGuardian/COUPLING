// FABRICATIO candidate: one native decision cycle, no parallel physical state.
import {dispatchAgency,recoverAgency} from './material-agency.mjs';
import {dispatchActio} from './actio-driver.mjs';
const check=b=>{if(!b)throw Error('FABRICATIO host cycle');};
const copy=x=>structuredClone(x);
function measured(measure,objective,input){
 const signals=measure(copy({...input,objective}));if(signals===null)return null;
 check(Array.isArray(signals)&&signals.length<=16);
 const amount=signals.find(s=>s?.name==='amount'&&s.unit===input.action.unit),metric=signals.find(s=>s?.name===objective.metric&&s.unit===objective.unit);
 return amount?.sigma===0&&amount.value===input.action.amount&&metric&&Number.isFinite(metric.value)&&Number.isFinite(metric.sigma)&&metric.sigma>=0?signals:null;
}
export class FabricatioDriver{
 #r;#s;#t;#read;#bind;#measure;#construction;#motion;#grips;#fabC23;#nativeFabrication;#realisatio;#instrumentExperiments;#executio;#continuus;#synergia;#busy=false;
 constructor(runtime,session,transport,{readLocal,bind,measure,construction=null,motion=null,grips=null,fabC23=null,nativeFabrication=null,realisatio=null,instrumentExperiments=null,executio=null,continuus=null,synergia=null}){
  check(typeof runtime?.advance==='function'&&typeof session?.fabricatioRound==='function'&&typeof session.advanceFabricatio==='function'&&typeof transport?.round==='function'&&[readLocal,bind,measure].every(x=>typeof x==='function'));
  this.#r=runtime;this.#s=session;this.#t=transport;this.#read=readLocal;this.#bind=bind;this.#measure=measure;check(construction===null||typeof construction.round==='function'&&typeof construction.reservations==='function'&&construction.usesMaterial?.(transport)===true);this.#construction=construction;check(motion===null||construction!==null&&motion.usesCoordinator?.(construction)===true&&typeof motion.step==='function');this.#motion=motion;check(grips===null||construction!==null&&grips.usesCoordinator?.(construction)===true&&typeof grips.step==='function'&&typeof grips.reservations==='function'&&typeof grips.ready==='function');this.#grips=grips;check(fabC23===null||typeof fabC23.trial==='function');this.#fabC23=fabC23;check(nativeFabrication===null||typeof nativeFabrication.commit==='function');this.#nativeFabrication=nativeFabrication;check(realisatio===null||nativeFabrication!==null&&realisatio.usesTransactions?.(nativeFabrication)===true);this.#realisatio=realisatio;check(instrumentExperiments===null||typeof instrumentExperiments.observe==='function');this.#instrumentExperiments=instrumentExperiments;check(executio===null||nativeFabrication!==null&&executio.usesTransactions?.(nativeFabrication)===true);this.#executio=executio;check(continuus===null||nativeFabrication!==null&&continuus.usesTransactions?.(nativeFabrication)===true);this.#continuus=continuus;check(synergia===null||typeof synergia.observe==='function');this.#synergia=synergia;
 }
 async changeFabricationReservation(request){check(!this.#busy&&typeof this.#nativeFabrication?.changeReservation==='function');this.#busy=true;try{return await this.#r.advance(()=>this.#nativeFabrication.changeReservation(this.#s,copy(request)));}finally{this.#busy=false;}}
 async commitNativeFabrication(request){check(!this.#busy&&this.#nativeFabrication!==null);this.#busy=true;try{return await this.#r.advance(async()=>{const result=await this.#nativeFabrication.commit(this.#s,copy(request));if(this.#realisatio&&['committed','refused'].includes(result.status))return {...result,learning:await this.#realisatio.deliver(this.#s,result.id)};return result;});}finally{this.#busy=false;}}
 async recoverNativeFabrication(id){check(!this.#busy&&this.#realisatio!==null);this.#busy=true;try{return await this.#r.advance(()=>this.#realisatio.deliver(this.#s,id));}finally{this.#busy=false;}}
 async projectNativeFabrication(){check(!this.#busy&&this.#realisatio!==null);this.#busy=true;try{return await this.#r.advance(()=>this.#realisatio.project());}finally{this.#busy=false;}}
 async executeManipulation(request){check(!this.#busy&&typeof this.#nativeFabrication?.commitManipulation==='function');this.#busy=true;try{return await this.#r.advance(async()=>{const out=await this.#nativeFabrication.commitManipulation(this.#s,copy(request));return out.status==='committed'?{...out,learning:await this.#nativeFabrication.deliverManipulation(this.#s,out.id)}:out;});}finally{this.#busy=false;}}
 async recoverManipulationObservation(id){check(!this.#busy&&typeof this.#nativeFabrication?.deliverManipulation==='function');this.#busy=true;try{return await this.#r.advance(()=>this.#nativeFabrication.deliverManipulation(this.#s,id));}finally{this.#busy=false;}}
 async executeGesture(request){check(!this.#busy&&typeof this.#nativeFabrication?.commitGesture==='function');this.#busy=true;try{return await this.#r.advance(async()=>{const out=await this.#nativeFabrication.commitGesture(this.#s,copy(request));return out.status==='committed'?{...out,learning:await this.#nativeFabrication.deliverGesture(this.#s,out.id)}:out;});}finally{this.#busy=false;}}
 async executeGestureCorrection(request,policy){check(!this.#busy&&typeof this.#nativeFabrication?.commitGesture==='function');this.#busy=true;try{return await this.#r.advance(async()=>{const out=await this.#nativeFabrication.commitGesture(this.#s,copy(request),copy(policy));return out.status==='committed'?{...out,learning:await this.#nativeFabrication.deliverGesture(this.#s,out.id)}:out;});}finally{this.#busy=false;}}
 async recoverGestureObservation(id){check(!this.#busy&&typeof this.#nativeFabrication?.deliverGesture==='function');this.#busy=true;try{return await this.#r.advance(()=>this.#nativeFabrication.deliverGesture(this.#s,id));}finally{this.#busy=false;}}
 async executeContinuousMotion(request){check(!this.#busy&&this.#continuus!==null);this.#busy=true;try{return await this.#r.advance(async()=>{const out=await this.#continuus.execute(this.#s,copy(request));return out.status==='committed'?{...out,learning:await this.#continuus.deliver(this.#s,out.id)}:out;});}finally{this.#busy=false;}}
 async recoverContinuousMotion(id){check(!this.#busy&&this.#continuus!==null);this.#busy=true;try{return await this.#r.advance(()=>this.#continuus.deliver(this.#s,id));}finally{this.#busy=false;}}
 async executeExperiment(request,selection){check(!this.#busy&&this.#synergia!==null&&selection!==null&&typeof selection==='object');this.#busy=true;try{return await this.#r.advance(()=>this.#synergia.observe(this.#s,copy(request),copy(selection)));}finally{this.#busy=false;}}
 async observeSynergia(request){check(!this.#busy&&this.#synergia!==null);this.#busy=true;try{return await this.#r.advance(()=>this.#synergia.observe(this.#s,copy(request)));}finally{this.#busy=false;}}
 async changePraxis(request){check(!this.#busy&&typeof this.#nativeFabrication?.changePraxis==='function');this.#busy=true;try{return await this.#r.advance(()=>this.#nativeFabrication.changePraxis(this.#s,copy(request)));}finally{this.#busy=false;}}
 async executeInstrument(request){check(!this.#busy&&this.#executio!==null);this.#busy=true;try{return await this.#r.advance(async()=>{const result=await this.#executio.execute(this.#s,copy(request));if(this.#realisatio&&['committed','refused'].includes(result.status))return {...result,learning:await this.#realisatio.deliver(this.#s,result.id)};return result;});}finally{this.#busy=false;}}
 async observeInstrumentExperiment(request){check(!this.#busy&&this.#instrumentExperiments!==null);this.#busy=true;try{return await this.#r.advance(()=>this.#instrumentExperiments.observe(this.#s,copy(request)));}finally{this.#busy=false;}}
 async trialFabC23(request){check(!this.#busy&&this.#fabC23!==null);this.#busy=true;try{return await this.#r.advance(()=>this.#fabC23.trial(this.#s,copy(request)));}finally{this.#busy=false;}}
 async cycle(){
  check(!this.#busy);this.#busy=true;const r=this.#r,s=this.#s,t=this.#t,report={settlements:[],dispatches:[]};
  try{
   const before=await r.advance(()=>{s.capture();return {tick:s.publicView().tick,agencies:s.pendingMaterialAgencies()};});report.tick=before.tick;
   // Reconcile and settle regardless of the social lifecycle; no rollback on expiry.
   for(const {observer,objective,intent} of before.agencies){
    if(intent.kind!=='material')continue;
    if(intent.dispatch!=='confirmed')await recoverAgency(r,s,objective,observer,{onAbsent:p=>{
      if(p.dispatch==='proposed'&&s.publicView().tick>p.tick)report.settlements.push({observer,subject:p.subject,...s.discardUndispatchedMaterial(observer,objective,p.sequence)});
    }});
    await r.advance(()=>{
     const p=s.materialPending(observer,objective);if(!p||p.kind!=='material'||p.dispatch!=='confirmed')return;
     const tick=s.publicView().tick;if(tick<=p.tick)return;
     const first=s.privateHistory(observer)?.rows.find(x=>x.id===p.subject+':action');
     if(tick-p.tick>32){report.settlements.push({observer,subject:p.subject,...s.closeUnobservedMaterial(observer,objective,p.sequence)});return;}
     if(!first||first.tick>=tick)return;
     const last=s.captureMaterialObservation(observer,objective,p.sequence,'outcome',x=>measured(this.#measure,objective,x));
     if(last)report.settlements.push({observer,subject:p.subject,...s.materialOutcome(observer,objective,{action:p.action,actionId:first.id,outcomeId:last.id})});
    });
   }
   const frame=await r.advance(()=>{
    const held=this.#grips?.reservations()??[],combined=this.#construction?.round(s,this.#read,{held}),social=combined?.material??t.round(s,this.#read),cp=t.checkpoint();check(social.tick===before.tick&&cp.lastRound===before.tick);
    const grip=this.#grips?.step(s)??null;
    // Preserve all reservations for this entire tick, even after release.
    const reserved=new Set([...(combined?.reserved??[]),...held,...(this.#grips?.reservations()??[])]);
    const local=input=>reserved.has(input.observer)?null:this.#read(input);
    return {social,grip,mechanical:combined?.mechanical??null,reserved:[...reserved],agreements:cp.rows,round:s.fabricatioRound(local,cp.rows)};
   });
   report.social=copy(frame.social);report.decisions=copy(frame.round.decisions);if(this.#construction){report.mechanical=copy(frame.mechanical);report.reserved=copy(frame.reserved);check(!report.decisions.some(d=>frame.reserved.includes(d.observer)&&d.intent));}
   if(this.#grips)report.grip=copy(frame.grip);
   if(this.#motion)report.motion=frame.grip&&frame.grip.status!=='idle'?{tick:before.tick,status:'grip-cycle'}:await r.advance(()=>{check(s.publicView().tick===before.tick);return this.#motion.step(s,{eligible:id=>this.#grips===null||this.#grips.ready(id)});});
   for(const d of frame.round.decisions){
    const p=d.intent;if(!d.objective||!p||p.kind!=='material'||p.dispatch!=='proposed'||p.tick!==before.tick||d.vitalPriority)continue;
    let result;
    if(d.agendaOwner==='collective'){
     const e=frame.agreements.find(e=>e.offer.id===d.offerId&&e.status==='active');if(!e)continue;
     result=await dispatchActio(r,s,t,e.offer,d.observer,{readLocal:this.#read,bind:(p,o)=>this.#bind(copy(p),copy(o.objective)),measure:x=>measured(this.#measure,d.objective,x)});
    }else{
     result=await dispatchAgency(r,s,d.objective,d.observer,i=>{
      const first=s.captureMaterialObservation(d.observer,d.objective,i.sequence,'action',x=>measured(this.#measure,d.objective,x));
      return first?this.#bind(copy(i),copy(d.objective)):null;
     });
    }
    report.dispatches.push({observer:d.observer,subject:p.subject,status:result.status});
   }
   const after=await r.advance(()=>{check(t.checkpoint().lastRound===s.publicView().tick);return s.advanceFabricatio(this.#read,t.checkpoint().rows,{excludedRoutes:frame.reserved});});
   check(after.tick===before.tick+1);return {...report,nextTick:after.tick,materialRoutes:copy(after.materialRoutes)};
  }finally{this.#busy=false;}
 }
}
