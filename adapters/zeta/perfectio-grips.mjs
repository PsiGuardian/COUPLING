import {artifexGripCommand} from './artifex-mechanics.mjs';
function makeGripLifecycle(gripCommand){
 const check=b=>{if(!b)throw RangeError('PERFECTIO grip lifecycle');};
 const copy=x=>JSON.parse(JSON.stringify(x)),nat=x=>Number.isSafeInteger(x)&&x>=0;
 const terminal=e=>!e||['withdrawn','expired','declined','suspended'].includes(e.status);
 const key=(id,i)=>id+':'+i,group=(id,i)=>'perf:'+id.slice(13)+':'+i;
 const same=(a,b)=>a?.humanId===b?.humanId&&a?.actorId===b?.actorId&&a?.bodyId===b?.bodyId;
 return class PerfectioGrips{
  #c;#w;#bind;#admit;#policy;#last=-1;#rows=new Map();
  constructor(coordinator,{world,bindActor,admitRevision,gripPolicy}){
   check(typeof coordinator?.checkpoint==='function'&&typeof coordinator?.review==='function'&&typeof world?.observe==='function'&&typeof world?.step==='function'&&[bindActor,admitRevision,gripPolicy].every(x=>typeof x==='function'));
   this.#c=coordinator;this.#w=world;this.#bind=bindActor;this.#admit=admitRevision;this.#policy=gripPolicy;
  }
  step(session){
   const tick=session.publicView().tick,cp=this.#c.checkpoint().mechanical,obs=this.#w.observe().observation;
   check(nat(tick)&&tick>this.#last&&cp.lastRound===tick&&obs?.domain==='physical-world'&&obs.schemaVersion===5&&nat(obs.revision)&&Array.isArray(obs.grips)&&Array.isArray(obs.actors));
   const finish=r=>{this.#last=tick;return {tick,...r};};
   const commit=(command,verify)=>{const r=this.#w.step(command);check(r.status==='committed'&&r.receipt?.id===command.id&&r.receipt.kind===command.kind&&r.observation.revision===obs.revision+1&&r.receipt.revision===r.observation.revision&&verify(r.observation));return r.observation.revision;};
   for(const [k,r] of this.#rows){
    const e=cp.rows.find(x=>x.offer.id===r.offerId),gs=obs.grips.filter(g=>g.group===r.group);
    check(gs.length>0&&gs.every(g=>g.a===r.hand&&g.b===r.body));
    const active=gs.filter(g=>g.status==='active');
    if(!active.length){r.status='closed';if(!e)this.#rows.delete(k);continue;}
    check(r.status==='owned');
    if(!terminal(e))continue;
    const b=this.#bind({observer:r.observer,tick,revision:obs.revision}),actor=obs.actors.find(a=>a.id===b?.actorId);
    if(!same(b,r.binding)||!actor||!active.every(g=>actor.activeGripIds.includes(g.id)))return finish({status:'cleanup-blocked',observer:r.observer});
    if(this.#policy({phase:'release',offerId:r.offerId,observer:r.observer,tick,revision:obs.revision})!==true)return finish({status:'cleanup-blocked',observer:r.observer});
    const revision=commit({id:r.group+':release',kind:'release-constraint',expectedRevision:obs.revision,actor:b.actorId,group:r.group},o=>{const g=o.grips.filter(x=>x.group===r.group);return g.length===gs.length&&g.every(x=>x.status!=='active');});
    r.status='closed';return finish({status:'released',group:r.group,observer:r.observer,revision});
   }
   for(const e of cp.rows.filter(x=>x.status==='active'&&x.acknowledgedTick!==null)){
    const o=e.offer,q=this.#c.review(session,o.id);if(!q)continue;
    check(q.hypotheses.length===2);
    for(const [i,h] of q.hypotheses.entries()){
     const observer=[o.requester,o.recipient][i],hand=[o.requesterHand,o.recipientHand][i],g=group(o.id,i),k=key(o.id,i);
     check(/^configuratio:[0-9]+:[1-9][0-9]*:[1-9][0-9]*$/.test(o.id)&&g.length<=80&&h.observer===observer&&h.manipulator===hand&&h.body===o.body&&h.reference===o.reference&&h.tick===tick&&h.movingFace===o.movingFace&&h.referenceFace===o.referenceFace);
     const own=this.#rows.get(k);if(own){if(own.status==='closed')return finish({status:'new-agreement-required',observer});continue;}
     if(obs.grips.some(x=>x.group===g))return finish({status:'unreconciled-group',observer});
     if(obs.grips.some(x=>x.status==='active'&&(x.a===hand&&x.b===o.body||x.b===hand&&x.a===o.body)))return finish({status:'external-grip',observer});
     if(this.#admit({observer,tick,revision:obs.revision,evidence:copy(h.evidence)})!==true)return finish({status:'unattested-revision',observer});
     const binding=this.#bind({observer,tick,revision:obs.revision});if(!binding)return finish({status:'unbound-actor',observer});
     const limits=this.#policy({phase:'acquire',offerId:o.id,observer,tick,revision:obs.revision});if(!limits)return finish({status:'acquisition-not-admitted',observer});
     const cmd=gripCommand(obs,{hypothesis:{...h,displacementM:h.translationM},binding,admitted:true,physicalRevision:obs.revision},{...limits,tick,id:g+':acquire',group:g});
     if(!cmd)return finish({status:'contact-unavailable',observer});
     const revision=commit(cmd,o2=>{const a=o2.grips.filter(x=>x.group===g);return a.length>0&&a.every(x=>x.status==='active'&&x.a===hand&&x.b===o.body);});
     this.#rows.set(k,{offerId:o.id,index:i,observer,hand,body:o.body,group:g,binding:copy(binding),status:'owned'});
     return finish({status:'acquired',group:g,observer,revision});
    }
   }
   return finish({status:'idle'});
  }
  usesCoordinator(c){return c===this.#c;}
  ready(offerId){
   const rows=[...this.#rows.values()].filter(r=>r.offerId===offerId&&r.status==='owned');
   if(rows.length!==2||new Set(rows.map(r=>r.index)).size!==2)return false;
   const obs=this.#w.observe().observation;
   return rows.every(r=>{const a=obs.actors.find(x=>x.id===r.binding.actorId);const gs=obs.grips.filter(g=>g.group===r.group);return !!a&&gs.length>0&&gs.every(g=>g.status==='active'&&g.a===r.hand&&g.b===r.body&&a.activeGripIds.includes(g.id));});
  }
  reservations(){return [...new Set([...this.#rows.values()].filter(r=>r.status==='owned').map(r=>r.observer))].sort();}
  checkpoint(){return {version:1,lastTick:this.#last,rows:[...this.#rows.values()].map(copy)};}
  static restore(cp,barrier,coordinator,deps){
   check(cp?.version===1&&nat(barrier)&&(cp.lastTick===-1||nat(cp.lastTick)&&cp.lastTick<=barrier)&&Array.isArray(cp.rows)&&cp.rows.length<=4096);
   const p=new this(coordinator,deps),obs=deps.world.observe().observation;p.#last=cp.lastTick;
   for(const r of cp.rows){
    check(typeof r.offerId==='string'&&/^configuratio:[0-9]+:[1-9][0-9]*:[1-9][0-9]*$/.test(r.offerId)&&[0,1].includes(r.index)&&r.group===group(r.offerId,r.index)&&typeof r.observer==='string'&&r.binding?.humanId===r.observer&&typeof r.binding.actorId==='string'&&typeof r.binding.bodyId==='string'&&['owned','closed'].includes(r.status));
    const k=key(r.offerId,r.index),gs=obs.grips.filter(g=>g.group===r.group);
    check(!p.#rows.has(k)&&gs.length>0&&gs.every(g=>g.a===r.hand&&g.b===r.body)&&(r.status==='owned'||gs.every(g=>g.status!=='active')));p.#rows.set(k,copy(r));
   }
   return p;
  }
 };
}
export const PerfectioGrips=makeGripLifecycle(artifexGripCommand);
