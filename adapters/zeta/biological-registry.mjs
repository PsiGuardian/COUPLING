// ZC-01: qualify host-declared mechanical associations with native lineage evidence.
// No biological creation, retirement by absence, or removal of physical bodies.
const check=b=>{if(!b)throw RangeError('ZC biological registry evidence');};
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const token=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,255}$/.test(x);
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function sampleBiologicalRegistry(registry,input,history,{add=[],retire=[]}={}){
 const cp=registry.checkpoint(),v=input?.representation;
 check(v?.schema===1&&token(v.worldId)&&v.worldId===cp.worldId&&nat(v.tick)&&Array.isArray(v.organisms)&&history?.schema===1&&history.worldId===v.worldId&&history.tick===v.tick&&history.afterTick===-1&&Array.isArray(history.events)&&history.capabilities?.humanLineage===true&&Array.isArray(add)&&Array.isArray(retire)&&new Set(retire).size===retire.length);
 const start=new Map(),dead=new Map(),ids=new Set();
 for(const e of history.events){
  check(e&&token(e.organismId)&&['human','animal'].includes(e.kind)&&e.organismId.startsWith(v.worldId+':'+e.kind+':')&&/^[1-9][0-9]*$/.test(e.organismId.slice((v.worldId+':'+e.kind+':').length))&&nat(e.tick)&&e.tick<=v.tick&&['founder','birth','death'].includes(e.type)&&e.eventId===e.organismId+':'+e.type+':'+e.tick&&!ids.has(e.eventId));
  ids.add(e.eventId);
  if(e.type==='death'){check(!dead.has(e.organismId));dead.set(e.organismId,e);}
  else{check(!start.has(e.organismId)&&Array.isArray(e.parents)&&e.parents.length===(e.type==='founder'?0:2)&&(e.type!=='founder'||e.tick===0));start.set(e.organismId,e);}
 }
 for(const [id,e] of dead){const b=start.get(id);check(b&&b.tick<=e.tick&&b.kind===e.kind&&b.species===e.species);}
 const live=new Map(v.organisms.map(x=>[x.id,x]));
 check(live.size===v.organisms.length&&live.size===start.size-dead.size);
 for(const [id,r] of live){const e=start.get(id);check(e&&!dead.has(id)&&e.kind===r.kind&&e.species===r.species&&e.tick===r.bornTick&&equal(e.parents,r.parents)&&e.sex===r.sex);}
 for(const r of cp.retired)check(dead.has(r.organismId));
 for(const r of cp.active)check(live.has(r.organismId)?!retire.includes(r.organismId):dead.has(r.organismId)&&retire.includes(r.organismId));
 for(const id of retire)check(dead.has(id)&&!live.has(id)&&cp.active.some(r=>r.organismId===id));
 for(const r of add)check(live.has(r.organismId)&&start.has(r.organismId));
 return registry.sample(input,{add,retire});
}
