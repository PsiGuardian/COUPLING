import {projectFauna} from './fauna-projection.js';
// Presentation-only projection: ZETA's cells are authoritative; subcell positions are visual.
// This does not claim navigability, collision handling or physical movement.
const nat=n=>Number.isSafeInteger(n)&&n>=0;
const idOK=n=>nat(n)&&n>0;
const opaque=s=>typeof s==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,95}$/.test(s);
export const ACTIONS=Object.freeze(['forage','explore','experiment','communicate','cooperate','rest','reproduce']);
const copy=x=>structuredClone(x);
export function projectPosition(id,cell,g,{minX=5,maxX=25,minZ=-17,maxZ=17}={}){
 if(!idOK(id)||!nat(cell)||!idOK(g?.width)||!idOK(g?.height)||cell>=g.width*g.height)throw Error('Invalid projection position');
 const dx=(maxX-minX)/g.width,dz=(maxZ-minZ)/g.height;
  // Hash 64-bit safe integer IDs without truncating them to 32-bit.
  const h=Array.from(String(id)).reduce((x,c)=>Math.imul(x^c.charCodeAt(0),16777619)>>>0,2166136261);
  const k=Math.imul(h^0x9e3779b9,2246822519)>>>0;
  const x=minX+(cell%g.width+.15+.7*(h/4294967296))*dx;
  const z=minZ+(Math.floor(cell/g.width)+.15+.7*(k/4294967296))*dz;
 return {x,z};
}
export function project(observation,{minX=5,maxX=25,minZ=-17,maxZ=17}={}){
 const o=observation,g=o?.grid;
 if(!o||!opaque(o.worldId)||!nat(o.tick)||!idOK(g?.width)||!idOK(g?.height)||!Number.isSafeInteger(g.width*g.height)||!Array.isArray(o.agents)||o.agents.length>10000)throw Error('Invalid observation');
 if(![minX,maxX,minZ,maxZ].every(Number.isFinite)||minX>=maxX||minZ>=maxZ)throw Error('Invalid projection bounds');
 const seen=new Set(),active=new Map();
 for(const row of o.activeInfluences??[]){const e=row.event;if(row.status==='active'&&e?.channel==='psi')active.set(e.agentId,e.eventId);}
 const actors=o.agents.map(a=>{
  if(!idOK(a.id)||seen.has(a.id)||!nat(a.cell)||a.cell>=g.width*g.height||!nat(a.age)||!ACTIONS.includes(a.action)||!(a.parent===null||idOK(a.parent)))throw Error('Invalid agent');seen.add(a.id);
  const {x,z}=a.natura?.position??projectPosition(a.id,a.cell,g,{minX,maxX,minZ,maxZ});
  return {key:JSON.stringify([o.worldId,a.id]),agentId:a.id,cell:a.cell,age:a.age,parent:a.parent,action:a.action,x,z,...(a.natura?{natura:copy(a.natura)}:{}),psiEventId:active.get(a.id)??null,...(a.vita?{vita:copy(a.vita)}:{})};
 });
 const resonanceActive=(o.activeInfluences??[]).filter(r=>r.status==='active'&&r.event.eventId.startsWith('resonance-')).map(r=>({...r.event,endTick:r.endTick,...(r.event.channel==='action-schedule'?{startTick:r.startTick+r.event.delay,effectiveIntensity:r.effectiveIntensity}:{})}));
 return {...(o.circulatio?{circulatio:copy(o.circulatio)}:{}),...(o.vitalis?{vitalis:copy(o.vitalis)}:{}),...(o.echo?{echo:copy(o.echo)}:{}),...(o.phantasia?{phantasia:copy(o.phantasia)}:{}),...(o.spectrum?{spectrum:copy(o.spectrum)}:{}),...(resonanceActive.length?{resonanceActive}:{}),schema:1,worldId:o.worldId,tick:o.tick,grid:copy(g),actors,summary:copy(o.summary??{}),...(o.biology?{biology:copy(o.biology)}:{}),...(o.fauna?{fauna:projectFauna(o.worldId,o.fauna,g)}:{})};
}
export function projectionDelta(previous,next){
 if(previous&&(previous.worldId!==next.worldId||previous.tick>next.tick))throw Error('Reset projection before world change or rewind');
 const a=new Map((previous?.actors??[]).map(x=>[x.key,x])),b=new Map(next.actors.map(x=>[x.key,x]));
 return {created:next.actors.filter(x=>!a.has(x.key)),updated:next.actors.filter(x=>a.has(x.key)&&JSON.stringify(x)!==JSON.stringify(a.get(x.key))),removed:[...a.keys()].filter(k=>!b.has(k))};
}
