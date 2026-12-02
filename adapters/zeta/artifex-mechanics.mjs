// ARTIFEX A: explicit local hypotheses -> native constraints. No motor solver.
const check=b=>{if(!b)throw RangeError('ARTIFEX invalid mechanical binding');};
const id=x=>typeof x==='string'&&x.length>0&&x.length<=96;
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const vector=x=>Array.isArray(x)&&x.length===3&&x.every(Number.isFinite);
const norm=x=>Math.hypot(...x),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),dist=(a,b)=>norm(a.map((x,i)=>x-b[i]));
function native(obs){check(obs?.domain==='physical-world'&&obs.schemaVersion===5&&nat(obs.revision)&&Array.isArray(obs.actors)&&Array.isArray(obs.bodies)&&Array.isArray(obs.grips));return obs;}
function participant(obs,p,tick,{requireTranslation=true}={}){
 const h=p?.hypothesis,b=p?.binding;check(h?.tick===tick&&nat(tick)&&id(h.body)&&id(h.reference)&&h.body!==h.reference&&h.observer===b?.humanId&&id(b.actorId)&&id(h.manipulator)&&vector(h.gripPointM)&&vector(h.gripNormal)&&Math.abs(norm(h.gripNormal)-1)<1e-6&&vector(h.displacementM)&&(!requireTranslation||norm(h.displacementM)>0)&&p.admitted===true&&p.physicalRevision===obs.revision);
 const a=obs.actors.find(x=>x.id===b.actorId),target=obs.bodies.find(x=>x.id===h.body);
 check(a&&a.mechanicalBodyId===b.bodyId&&(a.mechanicalBodyId===h.manipulator||a.segmentBodyIds?.includes(h.manipulator))&&target?.fixed===false&&target.id!==a.mechanicalBodyId&&!a.segmentBodyIds?.includes(target.id)&&obs.bodies.some(x=>x.id===h.reference));
 return {a,h};
}
// Ordered contact pair must match native hand->target order. Do not silently use
// reversed manifold indices; HYDROS remains the only admission authority.
export function artifexGripCommand(observation,p,{tick,id:commandId,group,preloadN,maxForceN,maxTorqueNm,releaseDistanceM}){
 const obs=native(observation),{a,h}=participant(obs,p,tick,{requireTranslation:false});
 check(id(commandId)&&id(group)&&obs.contacts?.status==='available'&&Array.isArray(obs.contacts.points));
 check([preloadN,maxForceN,maxTorqueNm,releaseDistanceM].every(x=>Number.isFinite(x)&&x>0)&&preloadN<=a.maxGripN&&maxForceN<=a.maxForceN&&maxTorqueNm<=a.maxTorqueNm);
 const points=obs.contacts.points.filter(x=>x.a===h.manipulator&&x.b===h.body);
 const matches=points.flatMap((x,i)=>vector(x.pointM)&&vector(x.normalAtoB)&&dist(x.pointM,h.gripPointM)<=1e-8&&dist(x.normalAtoB,h.gripNormal)<=1e-6?[i]:[]);
 if(matches.length!==1)return null;
 return {id:commandId,kind:'constrain',expectedRevision:obs.revision,actor:a.id,manipulatorBody:h.manipulator,body:h.body,group,constraintKind:'grip',contactIndices:matches,preloadN,maxForceN,maxTorqueNm,releaseDistanceM};
}
// This is an opt-in reduced manipulation adapter. The caller must attest both
// local choices and supply controller wrenches. It does not negotiate consent,
// calculate wrenches, or advance through a missing/lost grip.
export function artifexAdvanceCommand(observation,participants,{tick,id:commandId,durationS,substeps,iterations,wrenches}){
 const obs=native(observation);check(Array.isArray(participants)&&participants.length===2&&id(commandId)&&Array.isArray(wrenches)&&wrenches.length===2);
 const ps=participants.map(p=>participant(obs,p,tick));
 const [x,y]=ps;check(x.a.id!==y.a.id&&x.h.observer!==y.h.observer&&x.h.body===y.h.body&&x.h.reference===y.h.reference&&dist(x.h.displacementM,y.h.displacementM)<=1e-8);
 if(ps.some(({a,h})=>!obs.grips.some(g=>g.status==='active'&&g.a===h.manipulator&&g.b===h.body&&a.activeGripIds.includes(g.id))))return null;
 const forces=ps.map(({a,h})=>{const ws=wrenches.filter(w=>w.actor===a.id);check(ws.length===1);const w=ws[0];check(vector(w.forceN)&&vector(w.torqueNm)&&norm(w.forceN)<=a.maxForceN&&norm(w.torqueNm)<=a.maxTorqueNm&&dot(w.forceN,h.displacementM)>0&&a.workRemainingUJ>0);return {actor:a.id,forceN:w.forceN.slice(),torqueNm:w.torqueNm.slice()};});
 check(Number.isFinite(durationS)&&durationS>=1e-6&&durationS<=1&&nat(substeps)&&substeps>0&&nat(iterations)&&iterations>0&&iterations<=64);
 return {id:commandId,kind:'advance',expectedRevision:obs.revision,durationS,substeps,iterations,wrenches:forces};
}
// Displacement is measured between consecutive native revisions. Positive
// progress is a projection, never proof of arrival, contact or a viable bond.
export function artifexProgress(before,committed,body,direction){
 native(before);const after=native(committed?.observation);check(committed.status==='committed'&&committed.receipt?.kind==='advance'&&after.revision===before.revision+1&&committed.receipt.revision===after.revision&&vector(direction)&&norm(direction)>0);
 const a=before.bodies.find(x=>x.id===body),b=after.bodies.find(x=>x.id===body);check(vector(a?.positionM)&&vector(b?.positionM));
 const d=b.positionM.map((v,i)=>v-a.positionM[i]);return {body,fromRevision:before.revision,toRevision:after.revision,displacementM:d,distanceM:norm(d),progressM:dot(d,direction)/norm(direction),activeGripIds:after.grips.filter(g=>g.b===body&&g.status==='active').map(g=>g.id).sort()};
}
