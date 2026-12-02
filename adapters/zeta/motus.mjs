// MOTUS A: material-world v5 observation and locomotion receipt boundary.
// A native controller sample is not admission of a cognitive destination.
const check=b=>{if(!b)throw RangeError('MOTUS native boundary');};
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const token=x=>typeof x==='string'&&x.length>0&&x.length<=256;
const vec=x=>Array.isArray(x)&&x.length===3&&x.every(Number.isFinite);
const index=(a,k)=>{check(Array.isArray(a));const m=new Map();for(const r of a){check(token(r?.[k])&&!m.has(r[k]));m.set(r[k],r);}return m;};
const pose=(p,k)=>k==='human'?{x:p[0],z:p[2]}:{x:p[0],y:p[1],z:p[2]};
const valid=o=>o?.domain==='physical-world'&&o.schemaVersion===5&&o.sourceVersion===5&&nat(o.revision)&&Number.isFinite(o.physicalTimeS);
const unknown=i=>i?{intentId:i.id,admission:'unobserved',status:'unobserved',commandId:null,expectedRevision:null}:null;
export function materialLocomotionBatch({representation:v,locomotion:l,observation:o,bindings,scope,offsetM,calibrated,barrier,previous=null,transition=null,command=null}){
 check(v?.schema===1&&token(v.worldId)&&nat(v.tick)&&barrier===v.tick&&valid(o)&&l?.version===1&&l.tick===v.tick-1&&o.revision>l.revision&&(l.worldId===null||l.worldId===v.worldId&&l.scope===scope)&&token(scope)&&vec(offsetM)&&calibrated===true);
 const organisms=index(v.organisms,'id'),actors=index(o.actors,'id'),bodies=index(o.bodies,'id'),bind=index(bindings,'organismId'),intents=index(l.intents,'organismId');
 check(bind.size===organisms.size&&new Set(bindings.map(b=>b.actorId)).size===bind.size&&new Set(bindings.map(b=>b.bodyId)).size===bind.size);
 let sample=null,priorActors=null,priorBodies=null;
 if(previous!==null||transition!==null||command!==null){
  check(valid(previous)&&previous.revision===l.revision&&o.revision===previous.revision+1&&o.physicalTimeS>previous.physicalTimeS&&command?.kind==='advance'&&command.expectedRevision===previous.revision&&transition?.status==='committed'&&transition.receipt?.kind==='advance'&&transition.receipt.id===command.id&&transition.receipt.revision===o.revision&&transition.observation?.revision===o.revision&&JSON.stringify(transition.observation)===JSON.stringify(o)&&transition.projection?.scope===scope&&transition.projection.revision===o.revision);
  sample=index(transition.receipt.result?.locomotion??[],'actorId');priorActors=index(previous.actors,'id');priorBodies=index(previous.bodies,'id');
 }else check(v.tick===0&&l.revision===-1);
 const rows=[],mechanical=[];
 for(const [id,r] of organisms){
  const b=bind.get(id),a=actors.get(b?.actorId),body=bodies.get(b?.bodyId);
  check(b&&a&&body&&a.mechanicalBodyId===b.bodyId&&body.fixed===false&&vec(body.positionM)&&['human','animal'].includes(r.kind));
  const p=pose(body.positionM.map((n,i)=>n+offsetM[i]),r.kind),i=intents.get(id);
  rows.push({organismId:id,actorId:a.id,bodyId:body.id,position:p,command:unknown(i)});
  if(sample){
   const old=priorActors.get(a.id),pb=priorBodies.get(body.id),s=sample.get(a.id);
   check(old?.mechanicalBodyId===body.id&&pb&&vec(pb.positionM)&&nat(old.workRemainingUJ)&&nat(a.workRemainingUJ)&&old.workRemainingUJ>=a.workRemainingUJ);
   const debitUJ=old.workRemainingUJ-a.workRemainingUJ;
   if(s){check(old.locomotion&&a.locomotion&&a.locomotion.tick===old.locomotion.tick+1&&s.mode===a.locomotion.mode&&s.phase===a.locomotion.phase&&s.completedSteps===a.locomotion.completedSteps&&nat(s.workUJ)&&s.workUJ===debitUJ);}
   else check(!old.locomotion&&!a.locomotion);
   mechanical.push({organismId:id,actorId:a.id,bodyId:body.id,revision:o.revision,nativeCommandId:command.id,intentId:i?.id??null,intentAdmission:'unobserved',controllerSample:s?{tick:a.locomotion.tick,mode:s.mode,phase:s.phase,completedSteps:s.completedSteps,workUJ:s.workUJ}:null,actorDebitUJ:debitUJ,displacementM:Math.hypot(...body.positionM.map((n,i)=>n-pb.positionM[i]))});
  }
 }
 return {batch:{schema:1,worldId:v.worldId,scope,tick:v.tick,revision:o.revision,frame:'natura-world',rows},mechanical};
}
