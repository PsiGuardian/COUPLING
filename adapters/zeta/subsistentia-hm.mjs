// SUB-02: native HM-v1 direction/stop, staged only on an isolated candidate.
import {directionalRequest,directionalFeedback} from './gubernatio.mjs';
import {materialLocomotionBatch} from './motus.mjs';
const check=b=>{if(!b)throw RangeError('SUBSISTENTIA HM boundary');};
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const copy=structuredClone;
const order=(a,b)=>a<b?-1:a>b?1:0;
export function advanceHM(world,{representation:v,locomotion:l,bindings,scope,offsetM,command}){
 const initial=world.observe().observation;
 check(v.tick>0&&l.revision===initial.revision&&command?.kind==='advance'&&command.expectedRevision===initial.revision);
 const byId=new Map(bindings.map(b=>[b.organismId,b])),intents=new Map(l.intents.map(i=>[i.organismId,i])),records=[],requests=[];
 check(byId.size===bindings.length&&intents.size===l.intents.length&&v.organisms.length===bindings.length);
 const sorted=[...v.organisms].sort((a,b)=>order(a.id,b.id));
 for(const [index,o] of sorted.entries()){
  const b=byId.get(o.id),before=world.observe().observation,a=before.actors.find(x=>x.id===b?.actorId);
  check(b&&a&&a.mechanicalBodyId===b.bodyId);
  const i=intents.get(o.id);
  const request=i?directionalRequest({intent:i,binding:b,observation:before,scope,offsetM,calibrated:true,tick:v.tick}):null;
  if(request)requests.push(request);
  if(!a.locomotion||a.locomotion.mode==='stalled'){records.push({organismId:o.id,intentId:i?.id??null,admission:'unobserved',reason:'controller-unavailable',command:null,receipt:null});continue;}
  // HM is a horizontal, bounded-heading controller; never truncate a vertical goal.
  const unsupported=request&&Math.abs(request.directionWorld[1])>1e-9;
  const nativeIntent=!request||request.request==='hold-request'||unsupported?{kind:'stop'}:{kind:'move',directionXYZ:[request.directionWorld[0],0,request.directionWorld[2]]};
  const c={id:'hm:'+v.tick+':'+index,kind:'set-locomotion-intent',expectedRevision:before.revision,actor:a.id,intent:nativeIntent};
  const t=world.step(c),r=t.receipt?.result,next=t.observation,na=next.actors.find(x=>x.id===a.id);
  check(t.status==='committed'&&t.receipt.id===c.id&&t.receipt.kind===c.kind&&t.receipt.revision===before.revision+1&&next.revision===t.receipt.revision&&t.projection.scope===scope&&t.projection.revision===next.revision&&next.physicalTimeS===before.physicalTimeS&&eq(next.bodies,before.bodies)&&eq(next.balances,before.balances)&&r?.actorId===a.id&&r.intentId===c.id&&r.kind===nativeIntent.kind&&r.controllerReset===false&&['accepted','accepted-limited'].includes(r.status)&&na?.locomotion?.intention?.intentId===c.id&&na.locomotion.progress===null&&na.locomotion.tick===a.locomotion.tick&&na.locomotion.phase===a.locomotion.phase&&na.locomotion.completedSteps===a.locomotion.completedSteps);
  records.push({organismId:o.id,intentId:i?.id??null,admission:i&&!unsupported?'admitted':'unobserved',reason:unsupported?'vertical-direction-unsupported':null,command:c,receipt:t.receipt});
 }
 const previous=world.observe().observation,advance={...copy(command),expectedRevision:previous.revision};
 check(previous.revision===initial.revision+records.filter(r=>r.command).length);
 const transition=world.step(advance);
 // The existing MOTUS validator checks the final consecutive advance. Its input
 // revision is the actual post-admission boundary, not the biological clock.
 const data=materialLocomotionBatch({representation:v,locomotion:{...l,revision:previous.revision},observation:transition.observation,previous,transition,command:advance,bindings,scope,offsetM,calibrated:true,barrier:v.tick});
 const feedback=[],samples=transition.receipt.result.locomotion??[];
 for(const r of records){
  if(!r.command)continue;
  const b=byId.get(r.organismId),a=transition.observation.actors.find(a=>a.id===b.actorId),s=samples.find(s=>s.actorId===b.actorId),p=s?.progress;
  check(s?.intentId===r.command.id&&p?.intentId===r.command.id&&eq(a?.locomotion?.progress,p)&&['blocked','recovering','braking','holding','direction-limited','moving'].includes(p.status)&&Number.isSafeInteger(p.locomotorWorkUJ)&&p.locomotorWorkUJ>=0&&p.locomotorWorkUJ<=s.workUJ);
  const request=requests.find(q=>q.organismId===r.organismId),row=data.batch.rows.find(q=>q.organismId===r.organismId),m=data.mechanical.find(q=>q.organismId===r.organismId);
  m.nativeIntentId=r.command.id;m.nativeProgress=copy(p);m.intentAdmission=r.admission;
  if(request){
   // DirectionalFeedback requires the final advance's revision; the root did
   // not move during admission, so the original request geometry is unchanged.
   const f=directionalFeedback({...request,revision:previous.revision},previous,transition,advance);
   feedback.push({...f,nativeAdmission:r.admission,controllerStatus:p.status,limited:r.receipt.result.limited,physicalStopConfirmed:p.status==='holding',nativeIntentId:r.command.id});
   if(r.admission==='admitted')row.command={intentId:request.intentId,admission:'admitted',commandId:r.command.id,expectedRevision:r.command.expectedRevision,status:p.status==='blocked'?'failed':p.status==='recovering'?'unobserved':f.displacementM>1e-8?'realized':'stationary'};
  }
 }
 return {data,transition,advance,navigation:{requests,feedback,admissions:records}};
}
