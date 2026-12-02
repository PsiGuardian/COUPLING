// GUBERNATIO A: a request is not a native motor command or an admitted trajectory.
const check=b=>{if(!b)throw RangeError('GUBERNATIO boundary');};
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const token=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,255}$/.test(x);
const vec=x=>Array.isArray(x)&&x.length===3&&x.every(Number.isFinite);
const native=o=>o?.domain==='physical-world'&&o.schemaVersion===5&&o.sourceVersion===5&&nat(o.revision)&&Number.isFinite(o.physicalTimeS)&&Array.isArray(o.actors)&&Array.isArray(o.bodies);
const norm=x=>Math.hypot(...x),sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),copy=x=>JSON.parse(JSON.stringify(x));
const xy=(p,kind)=>kind==='human'?[p.x,0,p.z]:[p.x,p.y,p.z];
function root(o,b){check(native(o)&&token(b?.organismId)&&token(b.actorId)&&token(b.bodyId));const a=o.actors.filter(a=>a.id===b.actorId),r=o.bodies.filter(x=>x.id===b.bodyId);check(a.length===1&&r.length===1&&a[0].mechanicalBodyId===b.bodyId&&r[0].fixed===false&&vec(r[0].positionM));return {actor:a[0],body:r[0]};}
function geometry(o,b,offset,kind){const {actor,body}=root(o,b),p=body.positionM.map((x,i)=>x+offset[i]);if(kind==='human')p[1]=0;check(vec(p));return {actor,p};}
export function directionalRequest({intent,binding,observation,scope,offsetM,calibrated,tick,stopRadiusM=.15}){
 check(token(scope)&&vec(offsetM)&&calibrated===true&&nat(tick)&&intent?.tick===tick&&intent.organismId===binding?.organismId&&intent.id===intent.organismId+':locomotion:'+tick&&intent.frame==='natura-world'&&['human','animal'].includes(intent.kind)&&intent.from&&intent.target&&Number.isFinite(stopRadiusM)&&stopRadiusM>0&&stopRadiusM<=2);
 const {actor,p}=geometry(observation,binding,offsetM,intent.kind),from=xy(intent.from,intent.kind),target=xy(intent.target,intent.kind);check(vec(from)&&vec(target)&&norm(sub(from,p))<=1e-8);
 const delta=sub(target,p),distanceM=norm(delta);check(Number.isFinite(distanceM));
 const inside=distanceM<=stopRadiusM;
 return {version:1,scope,tick,revision:observation.revision,intentId:intent.id,organismId:binding.organismId,actorId:actor.id,bodyId:binding.bodyId,kind:intent.kind,frame:'natura-world',offsetM:copy(offsetM),fromM:p,targetM:target,stopRadiusM,distanceM,directionWorld:inside?[0,0,0]:delta.map(x=>x===0?0:x/distanceM),request:inside?'hold-request':'direction-request',status:'proposed',nativeAdmission:'unobserved'};
}
// Native advance alone cannot establish directional intent admission.
// Report progress relative to the original target, not root displacement alone.
export function directionalFeedback(request,previous,transition,command){
 check(request?.version===1&&request.status==='proposed'&&request.nativeAdmission==='unobserved'&&token(request.scope)&&token(request.intentId)&&vec(request.offsetM)&&vec(request.fromM)&&vec(request.targetM)&&['human','animal'].includes(request.kind)&&Number.isFinite(request.stopRadiusM)&&request.stopRadiusM>0&&request.stopRadiusM<=2&&native(previous)&&previous.revision===request.revision&&command?.kind==='advance'&&command.expectedRevision===previous.revision&&transition?.status==='committed'&&transition.receipt?.id===command.id&&transition.receipt.kind==='advance'&&transition.receipt.revision===previous.revision+1&&transition.projection?.scope===request.scope);
 const o=transition.observation;check(native(o)&&o.revision===previous.revision+1&&transition.projection.revision===o.revision&&o.physicalTimeS>previous.physicalTimeS);
 const b={organismId:request.organismId,actorId:request.actorId,bodyId:request.bodyId},a=geometry(previous,b,request.offsetM,request.kind),z=geometry(o,b,request.offsetM,request.kind),old=norm(sub(request.targetM,a.p)),remaining=norm(sub(request.targetM,z.p)),travel=norm(sub(z.p,a.p));check(norm(sub(a.p,request.fromM))<=1e-8&&Number.isFinite(remaining)&&Number.isFinite(travel));
 const progressM=old-remaining,epsilon=1e-8;
 return {intentId:request.intentId,nativeCommandId:command.id,fromRevision:previous.revision,revision:o.revision,positionM:z.p,remainingM:remaining,progressM,displacementM:travel,status:remaining<=request.stopRadiusM?'inside-radius':progressM>epsilon?'approaching':progressM< -epsilon?'regressing':travel>epsilon?'lateral':'stationary',nativeAdmission:'unobserved',physicalStopConfirmed:false,resourceAccessConfirmed:false};
}
// Geometric proximity is only a negative/positive candidate gate. Actual native
// resource admission and a stock transaction are required before consumption.
export function resourceProximity({observation,binding,site,association,scope,revision}){
 const {actor}=root(observation,binding);
 check(observation.revision===revision&&token(scope)&&association?.scope===scope&&association.revision===revision&&token(site?.id)&&['food','water'].includes(site.kind)&&association.siteId===site.id&&association.kind===site.kind&&token(association.slotId)&&Array.isArray(observation.slots)&&vec(actor.positionM)&&Number.isFinite(actor.reachM)&&actor.reachM>=0);
 const slots=observation.slots.filter(s=>s.id===association.slotId);check(slots.length===1&&vec(slots[0].positionM));
 const distanceM=norm(sub(slots[0].positionM,actor.positionM));
 return {organismId:binding.organismId,siteId:site.id,slotId:association.slotId,revision,distanceM,status:distanceM<=actor.reachM?'within-reach-candidate':'out-of-reach',resourceAccessConfirmed:false,consumptionAuthorized:false};
}
