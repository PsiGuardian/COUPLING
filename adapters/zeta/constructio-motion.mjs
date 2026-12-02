// CONSTRUCTIO B: bounded mechanical correction inside the native runtime barrier.
// An observed and acknowledged agreement is necessary but never sufficient.
import {configurationAdvance,configurationContact} from './configuratio-mechanics.mjs';
const check=b=>{if(!b)throw RangeError('CONSTRUCTIO motion');};
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const copy=x=>structuredClone(x);
const vector=x=>Array.isArray(x)&&x.length===3&&x.every(Number.isFinite);
const token=x=>typeof x==='string'&&x.length>0&&x.length<=96;
const validSample=x=>x&&token(x.body)&&token(x.reference)&&x.body!==x.reference&&nat(x.revision)&&typeof x.gripped==='boolean'&&vector(x.translationM)&&vector(x.axisWorld)&&Number.isFinite(x.angleRad)&&x.angleRad>=0&&x.angleRad<=Math.PI;
const ordered=(a,b)=>a<b?-1:a>b?1:0;
export class ConstructioMotion{
 #coordinator;#world;#binding;#witness;#effort;#options;#last=-1;#samples=new Map();
 constructor(coordinator,{world,bindActor,admitRevision,configurationEffort,options={}}){
  check(typeof coordinator?.review==='function'&&typeof world?.observe==='function'&&typeof world?.step==='function'&&[bindActor,admitRevision,configurationEffort].every(x=>typeof x==='function'));
  this.#coordinator=coordinator;this.#world=world;this.#binding=bindActor;this.#witness=admitRevision;this.#effort=configurationEffort;
  this.#options={durationS:options.durationS??.01,substeps:options.substeps??4,iterations:options.iterations??48,maxFraction:options.maxFraction??.01};
  const o=this.#options;check(Number.isFinite(o.durationS)&&o.durationS>=1e-6&&o.durationS<=1&&nat(o.substeps)&&o.substeps>0&&nat(o.iterations)&&o.iterations>0&&o.iterations<=64&&Number.isFinite(o.maxFraction)&&o.maxFraction>0&&o.maxFraction<=.1);
 }
 usesCoordinator(c){return c===this.#coordinator;}
 // At most one native correction pulse per tick. No automatic grip initiation,
 // release, or bond: each is a different native operation requiring admission.
 step(session,{eligible=()=>true}={}){
  check(typeof eligible==='function');
  const tick=session.publicView().tick,cp=this.#coordinator.checkpoint().mechanical;
  check(nat(tick)&&tick>this.#last&&cp.lastRound===tick);
  const active=cp.rows.filter(e=>e.status==='active'&&e.acknowledgedTick!==null).sort((a,b)=>ordered(a.offer.id,b.offer.id));
  const live=new Set(cp.rows.filter(e=>!['declined','expired','withdrawn'].includes(e.status)).map(e=>e.offer.id));
  for(const id of this.#samples.keys())if(!live.has(id))this.#samples.delete(id);
  const finish=r=>{this.#last=tick;return r;};
  for(const e of active){
   if(!eligible(e.offer.id))continue;
   const agreement=this.#coordinator.review(session,e.offer.id);if(!agreement)continue;
   const obs=this.#world.observe().observation;check(obs?.schemaVersion===5&&nat(obs.revision));
   const contact=configurationContact(obs,e.offer.body,e.offer.reference);
   if(contact.status==='face-candidate')return finish({tick,offerId:e.offer.id,status:'contact-candidate',revision:obs.revision,points:contact.points});
   const ps=[],samples=[],previous=this.#samples.get(e.offer.id);
   if(previous&&(previous.revision+1!==obs.revision||previous.tick+1!==tick))return finish({tick,offerId:e.offer.id,status:'feedback-gap'});
   for(const [i,h] of agreement.hypotheses.entries()){
    if(this.#witness({observer:h.observer,tick,revision:obs.revision,evidence:copy(h.evidence)})!==true)return finish({tick,offerId:e.offer.id,status:'unattested-revision'});
    const binding=this.#binding({observer:h.observer,tick,revision:obs.revision});if(!binding)return finish({tick,offerId:e.offer.id,status:'unbound-actor'});
    const actor=obs.actors.find(a=>a.id===binding.actorId),gripped=!!actor&&obs.grips.some(g=>g.status==='active'&&g.a===h.manipulator&&g.b===h.body&&actor.activeGripIds.includes(g.id));
    const sample={body:h.body,reference:h.reference,revision:obs.revision,gripped,translationM:h.translationM,axisWorld:h.axisWorld,angleRad:h.angleRad};check(validSample(sample));
    const effort=this.#effort(previous?.samples[i]??null,sample,{maxFraction:this.#options.maxFraction});
    samples.push(copy(sample));ps.push({admitted:true,physicalRevision:obs.revision,binding,hypothesis:h,effort});
   }
   if(ps.some(p=>p.effort.status!=='proposed'))return finish({tick,offerId:e.offer.id,status:'stopped',reasons:ps.map(p=>p.effort.reason??null)});
   const id='cst:'+e.offer.id.slice('configuratio:'.length)+':'+tick,command=configurationAdvance(obs,ps,{tick,id,...this.#options});
   if(!command)return finish({tick,offerId:e.offer.id,status:'blocked'});
   const r=this.#world.step(command);
   check(r.status==='committed'&&r.observation.revision===obs.revision+1&&r.receipt?.revision===r.observation.revision);
   this.#samples.set(e.offer.id,{tick,revision:obs.revision,samples});
   return finish({tick,offerId:e.offer.id,status:'committed',fromRevision:obs.revision,toRevision:r.observation.revision,receiptId:r.receipt.id});
  }
  return finish({tick,status:'idle'});
 }
 checkpoint(){return {version:1,lastTick:this.#last,options:copy(this.#options),samples:[...this.#samples].map(([id,v])=>({id,...copy(v)}))};}
 static restore(cp,barrier,coordinator,deps){
  check(cp?.version===1&&nat(barrier)&&(cp.lastTick===-1||nat(cp.lastTick)&&cp.lastTick<=barrier)&&Array.isArray(cp.samples)&&cp.samples.length<=4096);
  const x=new ConstructioMotion(coordinator,{...deps,options:cp.options});x.#last=cp.lastTick;
  for(const r of cp.samples){check(token(r.id)&&r.id.startsWith('configuratio:')&&!x.#samples.has(r.id)&&nat(r.tick)&&r.tick<=cp.lastTick&&nat(r.revision)&&Array.isArray(r.samples)&&r.samples.length===2&&r.samples.every(s=>validSample(s)&&s.revision===r.revision));x.#samples.set(r.id,{tick:r.tick,revision:r.revision,samples:copy(r.samples)});}
  return x;
 }
}
