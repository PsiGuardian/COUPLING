// CONCORDIA A: read-only founder adoption and persistent identity metadata.
// No native physical mutation, no live MOTUS barrier extension.
import {connectMechanicalAnatomy} from './mechanical-anatomy.mjs';
const check=(x,m)=>{if(!x)throw Error('CONCORDIA: '+m);};
const copy=structuredClone;
const token=x=>typeof x==='string'&&x.length>0&&x.length<=256;
const cmp=(a,b)=>a<b?-1:a>b?1:0;
const unique=a=>new Set(a).size===a.length;
export function connectConcordia(h,m){
 const hc=connectMechanicalAnatomy(h,m),pw=h.cinematicaPhysicalWorldPort;
 check(pw?.version===5&&typeof m.BiologicalEventProjection?.restore==='function'&&typeof m.RepresentationPopulation==='function','native providers');
 function context(bundle){
  const bio=m.BiologicalEventProjection.restore(copy(bundle.biological)),b=bio.checkpoint(),state=pw.restore(copy(bundle.physical)),view=b.previousRepresentation;
  check(bundle.version===1&&view&&bundle.tick===view.tick&&bundle.revision===state.revision&&JSON.stringify(b)===JSON.stringify(bundle.biological)&&JSON.stringify(pw.checkpoint(state))===JSON.stringify(bundle.physical),'common snapshot');
  const p=new m.RepresentationPopulation({worldId:b.worldId,visualAlgorithm:2,animalVisualAlgorithm:2,lod:'far'});
  p.apply({view,delta:{schema:1,worldId:b.worldId,tick:view.tick,fromTick:null,created:view.organisms,updated:[],removed:[]}});
  return {state,b,view,p};
 }
 function verify(c,row){
  const origin=c.b.events.find(e=>e.organismId===row.organismId&&e.type==='founder');
  check(origin?.eventId===row.originEventId&&row.adoptedTick>=origin.tick&&row.adoptedTick<=c.view.tick&&Number.isSafeInteger(row.adoptedRevision)&&row.adoptedRevision>=0&&row.adoptedRevision<=c.state.revision,'founder provenance');
  const rep=c.p.get(row.organismId);
  const a=hc.observe({worldId:c.b.worldId,state:c.state,actorId:row.actorId,expectedRevision:c.state.revision,representation:rep??null,bindings:rep?row.bindings:[]});
  check(a.primaryBodyId===row.bodyId&&unique(row.bindings.map(x=>x.regionId))&&unique(row.bindings.map(x=>x.bodyId))&&row.bindings.length===a.bodies.length&&a.bodies.every(b=>row.bindings.some(x=>x.bodyId===b.id)),'physical ownership');
  if(rep)check(a.organismId===row.organismId&&a.regions?.filter(x=>x.bodyId!==null).length===row.bindings.length,'anatomical mapping');
  return a;
 }
 function validate(reg,bundle){
  const c=context(bundle);
  check(reg?.version===1&&reg.worldId===c.b.worldId&&Array.isArray(reg.rows)&&reg.rows.length<=10000,'registry');
  const rows=reg.rows;
  check(unique(rows.map(r=>r.organismId))&&unique(rows.map(r=>r.actorId))&&unique(rows.flatMap(r=>r.bindings.map(x=>x.bodyId))),'duplicate ownership');
  for(const r of rows){
   check(token(r.organismId)&&token(r.actorId)&&token(r.bodyId)&&token(r.originEventId)&&Number.isSafeInteger(r.adoptedTick)&&Array.isArray(r.bindings),'identity');
   verify(c,r);
   const existing=bundle.bindings.filter(b=>b.organismId===r.organismId||b.actorId===r.actorId||b.bodyId===r.bodyId);
   check(existing.length<=1&&existing.every(b=>b.organismId===r.organismId&&b.actorId===r.actorId&&b.bodyId===r.bodyId),'MOTUS binding conflict');
   check(!bundle.bindings.some(b=>b.organismId!==r.organismId&&r.bindings.some(x=>x.bodyId===b.bodyId)),'MOTUS segment ownership conflict');
  }
  return true;
 }
 function initial(bundle){const c=context(bundle);return {version:1,worldId:c.b.worldId,rows:[]};}
 function adopt(reg,bundle,{organismId,actorId,bodyId,bindings,expectedRevision,expectedTick}){
  validate(reg,bundle);const c=context(bundle);
  check(expectedRevision===bundle.revision&&expectedTick===bundle.tick,'stale barrier');
  const origin=c.b.events.find(e=>e.organismId===organismId&&e.type==='founder');
  check(origin&&c.view.organisms.some(r=>r.id===organismId)&&!c.b.events.some(e=>e.organismId===organismId&&e.type==='death'),'living founder required');
  check(!reg.rows.some(r=>r.organismId===organismId),'already adopted');
  const row=copy({organismId,actorId,bodyId,bindings,originEventId:origin.eventId,adoptedTick:bundle.tick,adoptedRevision:bundle.revision});
  const next=copy(reg);next.rows.push(row);next.rows.sort((a,b)=>cmp(a.organismId,b.organismId));validate(next,bundle);
  return next;
 }
 function pending(reg,bundle){
  validate(reg,bundle);const c=context(bundle),live=new Set(c.view.organisms.map(r=>r.id)),owned=new Set(reg.rows.map(r=>r.organismId)),bound=new Set(bundle.bindings.map(r=>r.organismId));
  return copy(c.b.events.filter(e=>e.type==='birth'&&live.has(e.organismId)&&!owned.has(e.organismId)&&!bound.has(e.organismId)&&!c.b.events.some(d=>d.type==='death'&&d.organismId===e.organismId)).sort((a,b)=>a.tick-b.tick||cmp(a.organismId,b.organismId)));
 }
 return Object.freeze({version:1,initial,validate,adopt,pending});
}
