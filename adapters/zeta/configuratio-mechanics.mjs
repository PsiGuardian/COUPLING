// CONFIGURATIO: bridge bounded cognitive effort fractions to native actor wrenches.
// No physical solver; no command to a manipulated object. Trusted local choices
// and their physical revision must be supplied at the current runtime barrier.
const check=b=>{if(!b)throw RangeError('CONFIGURATIO mechanical binding');};
const vec=x=>Array.isArray(x)&&x.length===3&&x.every(Number.isFinite);
const norm=x=>Math.hypot(...x),distance=(a,b)=>norm(a.map((x,i)=>x-b[i]));
const token=x=>typeof x==='string'&&x.length>0&&x.length<=96;
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const scale=(v,s)=>v.map(x=>x*s);
function native(obs){check(obs?.domain==='physical-world'&&obs.schemaVersion===5&&nat(obs.revision)&&Array.isArray(obs.actors)&&Array.isArray(obs.bodies)&&Array.isArray(obs.grips));}
function validate(obs,p,tick){
 const h=p?.hypothesis,b=p?.binding,e=p?.effort;
 check(p?.admitted===true&&p.physicalRevision===obs.revision&&h?.tick===tick&&h.observer===b?.humanId&&token(h.body)&&token(h.reference)&&h.body!==h.reference&&token(h.movingFace)&&token(h.referenceFace)&&vec(h.translationM)&&vec(h.axisWorld)&&Number.isFinite(h.angleRad)&&h.angleRad>=0&&h.angleRad<=Math.PI&&(h.angleRad<=1e-9||Math.abs(norm(h.axisWorld)-1)<1e-6));
 check(e&&['proposed','stop'].includes(e.status)&&vec(e.forceFraction)&&vec(e.torqueFraction));
 const a=obs.actors.find(x=>x.id===b.actorId),target=obs.bodies.find(x=>x.id===h.body);
 check(a&&a.mechanicalBodyId===b.bodyId&&(a.mechanicalBodyId===h.manipulator||a.segmentBodyIds?.includes(h.manipulator))&&target?.fixed===false&&target.id!==a.mechanicalBodyId&&!a.segmentBodyIds?.includes(target.id)&&obs.bodies.some(x=>x.id===h.reference)&&[a.maxForceN,a.maxTorqueNm,a.workRemainingUJ].every(x=>Number.isFinite(x)&&x>=0));
 const grip=obs.grips.some(g=>g.status==='active'&&g.a===h.manipulator&&g.b===h.body&&a.activeGripIds.includes(g.id));
 return {a,h,e,grip};
}
export function configurationAdvance(observation,participants,{tick,id,durationS,substeps,iterations,maxFraction=.05}){
 native(observation);check(Array.isArray(participants)&&participants.length===2&&nat(tick)&&token(id)&&Number.isFinite(maxFraction)&&maxFraction>0&&maxFraction<=.1);
 const ps=participants.map(p=>validate(observation,p,tick)),[x,y]=ps;
 check(x.a.id!==y.a.id&&x.h.observer!==y.h.observer&&x.h.body===y.h.body&&x.h.reference===y.h.reference&&x.h.movingFace===y.h.movingFace&&x.h.referenceFace===y.h.referenceFace&&distance(x.h.translationM,y.h.translationM)<=1e-8&&Math.abs(x.h.angleRad-y.h.angleRad)<=1e-8&&distance(x.h.axisWorld,y.h.axisWorld)<=1e-8);
 if(ps.some(p=>!p.grip||p.e.status!=='proposed'||p.a.workRemainingUJ===0))return null;
 const wrenches=ps.map(({a,h,e})=>{
  check(norm(e.forceFraction)<=maxFraction+1e-12&&norm(e.torqueFraction)<=maxFraction+1e-12);
  check(norm(e.forceFraction)===0||dot(e.forceFraction,h.translationM)>0&&norm(h.translationM)>0);
  check(norm(e.torqueFraction)===0||h.angleRad>0&&dot(e.torqueFraction,h.axisWorld)>0);
  return {actor:a.id,forceN:scale(e.forceFraction,a.maxForceN),torqueNm:scale(e.torqueFraction,a.maxTorqueNm)};
 });
 if(wrenches.every(w=>norm(w.forceN)===0&&norm(w.torqueNm)===0))return null;
 check(Number.isFinite(durationS)&&durationS>=1e-6&&durationS<=1&&nat(substeps)&&substeps>=1&&nat(iterations)&&iterations>=1&&iterations<=64);
 return {id,kind:'advance',expectedRevision:observation.revision,durationS,substeps,iterations,wrenches};
}
// Contact detection is deliberately only a gate for the native bond admission.
// Presence of a face manifold does not establish area, deposit or material strength.
export function configurationContact(observation,body,reference){
 native(observation);check(token(body)&&token(reference)&&body!==reference);
 if(observation.contacts?.status!=='available')return {status:'unobserved',points:0};
 const points=observation.contacts.points.filter(p=>(p.a===body&&p.b===reference||p.a===reference&&p.b===body)&&vec(p.pointM)&&vec(p.normalAtoB));
 const unique=new Set(points.map(p=>JSON.stringify(p.pointM)));
 return {status:unique.size>=3?'face-candidate':'insufficient-contact',points:unique.size};
}
