// INCARNATIO: candidate lifecycle aggregate; only native HYDROS commits create bodies.
// No ZETA step, no automatic funding, no second writer to a live MOTUS world.
import {connectFundedActorCreation} from './funded-actor.mjs';
import {connectMechanicalAnatomy} from './mechanical-anatomy.mjs';
const check=(x,m)=>{if(!x)throw Error('INCARNATIO: '+m);};
const copy=structuredClone,nat=x=>Number.isSafeInteger(x)&&x>=0,id=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,95}$/.test(x);
function canonical(x){if(x===null||typeof x!=='object')return JSON.stringify(x);if(Array.isArray(x))return '['+x.map(canonical).join(',')+']';return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}';}
const eq=(a,b)=>canonical(a)===canonical(b);
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const graph=p=>p.kind==='human'?p.geometry?.anatomy:p.geometry?.graph;
export function connectIncarnatio(h,m,{providerKey}={}){
 check(id(providerKey)&&h?.cinematicaPhysicalWorldPort?.version===5&&typeof m?.BiologicalEventProjection?.restore==='function'&&typeof m?.RepresentationPopulation==='function','explicit providers');
 const pw=h.cinematicaPhysicalWorldPort,creation=connectFundedActorCreation(h,m),hc=connectMechanicalAnatomy(h,m);
 function population(view){const p=new m.RepresentationPopulation({worldId:view.worldId,visualAlgorithm:2,animalVisualAlgorithm:2,lod:'far'});p.apply({view,delta:{schema:1,worldId:view.worldId,tick:view.tick,fromTick:null,created:view.organisms,updated:[],removed:[]}});return p;}
 function restore(c){
  check(c?.version===1&&c.providerKey===providerKey&&id(c.worldId)&&nat(c.sequence)&&Array.isArray(c.admissions)&&Array.isArray(c.history)&&c.history.length===c.sequence&&c.history.length<=1024,'checkpoint header');
  const state=pw.restore(copy(c.physical)),bio=m.BiologicalEventProjection.restore(copy(c.biological)),b=bio.checkpoint();
  check(state.version===5&&eq(pw.checkpoint(state),c.physical)&&b.worldId===c.worldId&&eq(b,c.biological),'native checkpoint');
  const origins=new Map(),deaths=new Map(),live=new Map((b.previousRepresentation?.organisms??[]).map(r=>[r.id,r]));
  for(const e of b.events){if(e.type==='death')deaths.set(e.organismId,e);else origins.set(e.organismId,e);}
  const history=new Map(),authorizations=new Set(),actors=new Set(),bodies=new Set(),admissions=new Map();
  for(let i=0;i<c.history.length;i++){
   const x=c.history[i];check(id(x?.request?.id)&&x.request.expectedSequence===i&&!history.has(x.request.id)&&x.result.sequence===i+1&&['ingest','admit','defer'].includes(x.request.action?.kind),'request history');
   history.set(x.request.id,x);
   if(x.request.action.kind==='admit'){const auth=x.request.action.authorization;check(id(auth?.id)&&!authorizations.has(auth.id),'authorization reuse');authorizations.add(auth.id);}
  }
  for(const a of c.admissions){
   const origin=origins.get(a.organismId),entry=history.get(a.transactionId),j=state.journal.find(x=>x.id===a.transactionId),cmd=j&&JSON.parse(j.command),actor=state.matter.actors.find(x=>x.id===a.actorId);
   check(origin&&origin.eventId===a.originEventId&&!admissions.has(a.organismId)&&!actors.has(a.actorId)&&actor&&entry?.result?.status==='incarnated'&&entry.request.action.organismId===a.organismId&&entry.request.action.newActor.id===a.actorId&&cmd?.kind==='create-actor'&&cmd.newActor.id===a.actorId&&eq(j.receipt,a.receipt)&&j.receipt.result.mechanicallyBound===true&&eq(cmd.funding,entry.request.action.funding),'admission history');
   check(eq(a.bindings,entry.request.action.segments.map(x=>({regionId:x.regionId,attachmentId:x.attachmentId,bodyId:x.stockId})))&&eq(a.bindings.map(x=>x.bodyId),cmd.anatomy.segments.map(x=>x.id)),'native segment history');
   for(const x of a.bindings){check(!bodies.has(x.bodyId),'body identity reuse');bodies.add(x.bodyId);}
   const binding=state.actorBindings.find(x=>x.actorId===a.actorId);
   // This candidate admits bodies only. Any future retirement/topology change needs an explicit migration.
   check(binding?.bodyId===cmd.anatomy.primaryBodyId&&a.bindings.every(x=>state.mechanics.bodies.some(b=>b.id===x.bodyId)),'admitted anatomy no longer present');
   admissions.set(a.organismId,a);actors.add(a.actorId);
  }
  check(c.history.filter(x=>x.result.status==='incarnated').length===admissions.size,'admission coverage');
  return {state,bio,b,origins,deaths,live,history,authorizations,admissions};
 }
 function view(c,r=restore(c)){
  const rows=[];for(const [organismId,origin] of r.origins){
   const a=r.admissions.get(organismId),death=r.deaths.get(organismId)??null,present=r.live.has(organismId),attempt=[...c.history].reverse().find(x=>x.request.action.organismId===organismId)?.result??null;
   rows.push({organismId,origin:copy(origin),death:copy(death),present,actorId:a?.actorId??null,transactionId:a?.transactionId??null,status:a?(death?'death-confirmed-body-retained':present?'incarnated':'absent-body-retained'):death?'closed-without-incarnation':!present?'absent-awaiting-witness':attempt?.status==='deferred'?'deferred':attempt?.status==='not-published'?'not-published':'pending',lastAttempt:copy(attempt)});
  }
  for(const organismId of r.live.keys())if(!r.origins.has(organismId))rows.push({organismId,origin:null,death:null,present:true,actorId:null,transactionId:null,status:'lineage-unavailable',lastAttempt:null});
  return copy({version:1,worldId:c.worldId,sequence:c.sequence,biologicalTick:r.bio.cursor,physicalRevision:r.state.revision,rows});
 }
 function initial({worldId,state}){
  check(id(worldId)&&state?.version===5,'initial world');const bio=new m.BiologicalEventProjection({worldId});
  const c={version:1,providerKey,worldId,sequence:0,biological:bio.checkpoint(),physical:pw.checkpoint(copy(state)),admissions:[],history:[]};restore(c);return copy(c);
 }
 function prepare(c,request){
  const r=restore(c);check(exact(request,['id','expectedSequence','action'])&&id(request.id)&&nat(request.expectedSequence),'request');
  const prior=r.history.get(request.id);if(prior){check(eq(prior.request,request),'request conflict');return copy({retry:true,checkpoint:c,result:prior.result});}
  check(request.expectedSequence===c.sequence&&c.sequence<1024,'stale or exhausted sequence');
  const a=request.action,n=copy(c);n.sequence++;let result={sequence:n.sequence,status:null};
  if(a?.kind==='ingest'){
   check(exact(a,['kind','packet']),'ingest fields');const v=r.bio.apply(copy(a.packet));n.biological=r.bio.checkpoint();result={...result,status:'observed',tick:v.tick,eventCount:v.events.length};
  }else if(a?.kind==='admit'||a?.kind==='defer'){
   const origin=r.origins.get(a.organismId);check(origin&&r.live.has(a.organismId)&&!r.deaths.has(a.organismId)&&!r.admissions.has(a.organismId),'organism not eligible');
   if(a.kind==='defer'){check(exact(a,['kind','organismId','reason'])&&typeof a.reason==='string'&&a.reason.length>0&&a.reason.length<=256,'defer fields');result={...result,status:'deferred',reason:a.reason};}
   else{
    check(exact(a,['kind','organismId','authorization','newActor','funding','primaryRegionId','segments','joints']),'admission fields');
    const auth=a.authorization;
    check(exact(auth,['id','worldId','organismId','expectedRevision','actorId','fromActorId','workUJ'])&&id(auth.id)&&!r.authorizations.has(auth.id)&&auth.worldId===c.worldId&&auth.organismId===a.organismId&&auth.expectedRevision===r.state.revision&&auth.actorId===a.newActor?.id&&auth.fromActorId===a.funding?.fromActorId&&auth.workUJ===a.funding?.workUJ&&nat(auth.workUJ),'explicit host funding authorization');
    check(!r.state.journal.some(j=>j.id===request.id)&&!r.state.matter.actors.some(x=>x.id===a.newActor.id),'transaction or actor already exists');
    const p=population(r.b.previousRepresentation).get(a.organismId),g=p&&graph(p);check(g,'native representation anatomy unavailable');
    const reference={graph:g,actorId:a.newActor.id,primaryRegionId:a.primaryRegionId,segments:a.segments,joints:a.joints};
    let staged;
    try{staged=creation.prepare({worldId:c.worldId,state:r.state,expectedRevision:r.state.revision,transactionId:request.id,newActor:a.newActor,funding:a.funding,reference,representation:p});}
    catch(e){result={...result,status:'not-published',reason:String(e?.message??e).slice(0,512)};}
    if(staged){
     check(staged.status==='prepared-not-published'&&staged.anatomy?.organismId===a.organismId&&staged.receipt.result.mechanicallyBound===true,'native admitted anatomy');
     n.physical=pw.checkpoint(staged.state);
     n.admissions.push({organismId:a.organismId,originEventId:origin.eventId,actorId:a.newActor.id,transactionId:request.id,bindings:copy(staged.bindings),receipt:copy(staged.receipt)});
     result={...result,status:'incarnated',physicalRevision:staged.state.revision,actorId:a.newActor.id,receipt:copy(staged.receipt)};
    }
   }
  }else check(false,'unsupported action');
  n.history.push({request:copy(request),result:copy(result)});restore(n);
  return copy({retry:false,checkpoint:n,result});
 }
 function project(c){
  const r=restore(c),p=r.b.previousRepresentation?population(r.b.previousRepresentation):null,rows=[];
  for(const [organismId,a] of r.admissions){
   const representation=p?.get(organismId)??null;
   rows.push({organismId,biologicalPresence:r.live.has(organismId),confirmedDeath:copy(r.deaths.get(organismId)??null),anatomy:hc.observe({worldId:c.worldId,state:r.state,actorId:a.actorId,expectedRevision:r.state.revision,representation,bindings:representation?a.bindings:[]})});
  }
  return copy({version:1,worldId:c.worldId,biologicalTick:r.bio.cursor,physicalRevision:r.state.revision,rows,locomotionAuthority:'unchanged'});
 }
 return Object.freeze({version:1,initial,prepare,observe:view,project,validate(c){restore(c);return true;}});
}
