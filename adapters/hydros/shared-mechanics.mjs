// Shared mechanical authority adapter. No physical or cognitive algorithm.
const check=(x,m)=>{if(!x)throw Error('SYNCHRONIA shared: '+m);};
const copy=structuredClone,nat=x=>Number.isSafeInteger(x)&&x>=0,token=x=>typeof x==='string'&&x.length>0&&x.length<=256;
const modes=['autonomia','societas','coexistentia','multitudo'];
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const finiteTime=x=>Number.isFinite(x)&&x>=0;
function requirePort(h,name,methods){const p=h?.[name];check(p?.version===1&&methods.every(k=>typeof p[k]==='function'),name+' v1 required');return p;}
function partition(world,groups){
 check(world?.version===8&&finiteTime(world.timeS)&&Array.isArray(world.bodies)&&Array.isArray(world.joints)&&Array.isArray(world.grips)&&world.grips.length===0,'native CINEMATICA world/no grips required');
 check(Array.isArray(groups)&&groups.length>0&&new Set(groups.map(g=>g.id)).size===groups.length,'group identities');
 const mobile=new Set(world.bodies.filter(b=>!b.fixed).map(b=>b.id)),owners=new Map();
 for(const g of groups){check(token(g.id)&&Array.isArray(g.bodyIds)&&g.bodyIds.length>0,'group scope');for(const id of g.bodyIds){check(mobile.has(id)&&!owners.has(id),'body partition');owners.set(id,g.id);}}
 check(owners.size===mobile.size,'complete partition');
 for(const j of world.joints)check(owners.has(j.a)&&owners.get(j.a)===owners.get(j.b)&&owners.get(j.a)===owners.get(j.ownerBody),'joint scope');
 return groups.map(g=>({id:g.id,bodyIds:[...g.bodyIds]}));
}
export function connectSharedMechanics(h,{mode}={}){
 check(modes.includes(mode),'explicit mode required');
 const cin=requirePort(h,'cinematicaPort',['observe']),soc=mode==='autonomia'?null:requirePort(h,'societasPort',['observe','step']);
 const provider=mode==='autonomia'?requirePort(h,'autonomiaPort',['stepShared']):mode==='societas'?soc:requirePort(h,mode+'Port',['step']);
 function inspect(state,groups){
  const world=mode==='autonomia'?state:state.world;
  const roster=partition(world,mode==='autonomia'?groups:state.members);
  const mechanical=cin.observe(copy(world)),controller=mode==='autonomia'?null:soc.observe(copy(state));
  if(controller!==null)check(nat(controller.tick)&&controller.tick===state.tick&&controller.timeS===world.timeS&&equal(controller.members.map(m=>m.id),roster.map(g=>g.id))&&state.members.every(m=>!Object.hasOwn(m.controller.event,'mechanics')),'controller clock/scope');
  if(mode==='multitudo')check(world.populationProfile===provider.profile,'population profile required');
  return {timeS:world.timeS,controllerTick:controller?.tick??null,roster,bodies:copy(world.bodies),mechanical,controller,coordinateFrame:'native-cinematica-world',materialObservation:null};
 }
 return Object.freeze({version:1,mode,inspect(state,groups){return copy(inspect(state,groups));},
  prepare(state,{groups,execution={}}={}){
   const before=inspect(state,groups),world=mode==='autonomia'?state:state.world;
   // Exactly one call into the selected public native port. Internal substeps and shadow solves belong to HYDROS.
   const out=mode==='autonomia'?provider.stepShared(copy(state),copy(groups),copy(execution)):provider.step(copy(state),copy(execution));
   const after=inspect(out.state,groups),report=out.report;
   check(equal(after.roster,before.roster)&&after.timeS>before.timeS,'native clock/partition mismatch');
   const duration=mode==='autonomia'?execution.durationS:state.sampleS;
   check(Number.isFinite(duration)&&duration>0&&Math.abs(after.timeS-before.timeS-duration)<=1e-8*Math.max(1,after.timeS),'native duration mismatch');
   if(mode!=='autonomia')check(after.controllerTick===before.controllerTick+1,'native phase tick mismatch');
   const rows=mode==='autonomia'?report.groups:report.members;
   check(Array.isArray(rows)&&equal(rows.map(r=>r.id),before.roster.map(g=>g.id))&&nat(report.workUJ),'native receipt coverage');
   const work=rows.map(r=>mode==='autonomia'?r.workUJ:r.receipt.workUJ);
   check(work.every(nat)&&work.reduce((n,x)=>n+x,0)===report.workUJ,'native work ledger');
   const nextWorld=mode==='autonomia'?out.state:out.state.world;
   check(equal(world.bodies.map(b=>b.id),nextWorld.bodies.map(b=>b.id)),'native body identity changed');
   return copy({state:out.state,observation:after,report});
  }
 });
}
// A single-owner in-memory mechanical state. Persistent atomic bundles and cross-provider
// recovery are the responsibility of UNIVERSALIS/PERSISTENTIA, not this class.
export class SharedMechanics{
 #port;#state;#revision;#groups;#busy=false;#stamp=null;
 constructor(port,{state,groups=null,revision=0,stamp=null}={}){
  check(port?.version===1&&modes.includes(port.mode)&&nat(revision),'host configuration');
  this.#port=port;this.#state=copy(state);this.#revision=revision;this.#groups=copy(groups);
  const o=port.inspect(this.#state,this.#groups);
  check(stamp===null||nat(stamp.barrier)&&stamp.revision===revision&&stamp.timeS===o.timeS&&stamp.controllerTick===o.controllerTick,'checkpoint stamp');
  this.#stamp=copy(stamp);
 }
 observe(){return copy({version:1,mode:this.#port.mode,revision:this.#revision,stamp:this.#stamp,...this.#port.inspect(this.#state,this.#groups)});}
 checkpoint(){check(!this.#busy,'busy');return copy({version:1,mode:this.#port.mode,state:this.#state,groups:this.#groups,revision:this.#revision,stamp:this.#stamp});}
 static restore(port,s){check(s?.version===1&&port.mode===s.mode,'checkpoint mode');return new SharedMechanics(port,s);}
 // Caller must invoke under the shared runtime gate. The host barrier is not a native tick.
 step({expectedRevision,barrier,execution={},groups=this.#groups},readBarrier){
  check(!this.#busy&&expectedRevision===this.#revision&&nat(barrier)&&typeof readBarrier==='function'&&readBarrier()===barrier&&(!this.#stamp||barrier>=this.#stamp.barrier)&&this.#revision<Number.MAX_SAFE_INTEGER,'stale or busy barrier');
  this.#busy=true;
  try{
   if(this.#port.mode==='autonomia')check(equal(partition(this.#state,groups),partition(this.#state,this.#groups)),'partition change requires explicit new host');
   else check(groups===null,'controller groups owned by native state');
   const n=this.#port.prepare(this.#state,{groups,execution});
   check(readBarrier()===barrier,'barrier drift');
   const stamp={barrier,revision:this.#revision+1,timeS:n.observation.timeS,controllerTick:n.observation.controllerTick};
   const result=copy({version:1,mode:this.#port.mode,stamp,report:n.report,observation:n.observation});
   this.#state=n.state;this.#revision=stamp.revision;this.#stamp=stamp;
   // Current command contractions are not retained as a second controller state.
   return result;
  }finally{this.#busy=false;}
 }
}
export function advanceSharedUnderGate(runtime,host,command,readBarrier){
 check(typeof runtime?.advance==='function'&&host instanceof SharedMechanics,'UNIVERSALIS gate required');
 return runtime.advance(()=>host.step(command,readBarrier));
}
// Validate explicit region associations against an actual native group roster and a
// MORPHOS projection at the biological observation. No pose transform or body synthesis.
export function bindSharedAnatomy({representation,observation,projection,bindings,barrier}){
 check(representation?.schema===1&&token(representation.worldId)&&nat(representation.tick)&&nat(barrier)&&observation?.stamp?.barrier===barrier&&typeof projection?.get==='function'&&Array.isArray(bindings),'binding stamp');
 const rows=new Map(representation.organisms.map(r=>[r.id,r])),groups=new Map(observation.roster.map(g=>[g.id,g])),seenOrganisms=new Set(),seenGroups=new Set();
 check(rows.size===representation.organisms.length&&groups.size===observation.roster.length,'binding roster');
 return copy({version:1,worldId:representation.worldId,biologicalTick:representation.tick,barrier,mechanicalRevision:observation.revision,rows:bindings.map(b=>{
  const r=rows.get(b.organismId),g=groups.get(b.groupId),p=projection.get(b.organismId);
  check(r&&g&&p?.id===r.id&&equal(p.native,r)&&!seenOrganisms.has(r.id)&&!seenGroups.has(g.id),'explicit identity');seenOrganisms.add(r.id);seenGroups.add(g.id);
  const graph=r.kind==='human'?p.geometry?.anatomy:p.geometry?.graph;
  check(Array.isArray(graph?.regions)&&Array.isArray(b.regions)&&b.regions.length<=graph.regions.length,'anatomy unavailable');
  const seenRegions=new Set(),seenBodies=new Set();
  for(const x of b.regions){const region=graph.regions.find(a=>a.id===x.regionId);check(region&&region.attachment===x.attachmentId&&g.bodyIds.includes(x.bodyId)&&!seenRegions.has(x.regionId)&&!seenBodies.has(x.bodyId),'region/body association');seenRegions.add(x.regionId);seenBodies.add(x.bodyId);}
  return {organismId:r.id,groupId:g.id,regions:graph.regions.map(r=>({regionId:r.id,attachmentId:r.attachment,bodyId:b.regions.find(x=>x.regionId===r.id)?.bodyId??null})),unboundBodies:g.bodyIds.filter(x=>!seenBodies.has(x)),frameTransform:null,authority:'host-declared-not-native-anatomical-proof'};
 })});
}

// Lifecycle registry for host-declared associations, not an organism factory.
// Retiring a binding does not delete a physical body, and a dead organism's group
// cannot be reused without a separately designed lifecycle migration.
export class SharedAnatomyRegistry{
 #world;#active=[];#retired=[];#last=null;
 constructor(worldId){check(token(worldId),'registry world');this.#world=worldId;}
 sample(input,{add=[],retire=[]}={}){
  const view=input?.representation,obs=input?.observation;
  check(view?.worldId===this.#world&&nat(view.tick)&&nat(obs?.revision)&&nat(input.barrier)&&Array.isArray(add)&&Array.isArray(retire)&&new Set(retire).size===retire.length,'registry sample');
  if(this.#last)check(view.tick>=this.#last.biologicalTick&&obs.revision>=this.#last.mechanicalRevision&&input.barrier>=this.#last.barrier,'registry clock regression');
  const live=new Set(view.organisms.map(r=>r.id)),groups=new Map(obs.roster.map(g=>[g.id,g]));
  const active=this.#active.filter(b=>!retire.includes(b.organismId)),retired=copy(this.#retired);
  for(const id of retire){const b=this.#active.find(b=>b.organismId===id);check(b&&!live.has(id),'explicit retirement requires absent biological identity');retired.push(copy(b));}
  const used=()=>[...active,...retired];
  for(const b of add){
   const g=groups.get(b.groupId);check(live.has(b.organismId)&&g&&!used().some(x=>x.organismId===b.organismId||x.groupId===b.groupId||x.bodyIds.some(id=>g.bodyIds.includes(id))),'identity reuse');
   active.push({...copy(b),bodyIds:[...g.bodyIds]});
  }
  for(const b of active)check(groups.has(b.groupId)&&equal(groups.get(b.groupId).bodyIds,b.bodyIds),'group topology changed');
  const out=bindSharedAnatomy({...input,bindings:active});
  this.#active=copy(active);this.#retired=retired;this.#last={biologicalTick:out.biologicalTick,mechanicalRevision:out.mechanicalRevision,barrier:out.barrier};
  return out;
 }
 checkpoint(){return copy({version:1,worldId:this.#world,active:this.#active,retired:this.#retired,last:this.#last});}
 static restore(s){
  check(s?.version===1&&Array.isArray(s.active)&&Array.isArray(s.retired)&&(s.last===null||nat(s.last.biologicalTick)&&nat(s.last.mechanicalRevision)&&nat(s.last.barrier)),'registry checkpoint');
  const r=new SharedAnatomyRegistry(s.worldId),all=[...s.active,...s.retired],orgs=new Set(),groups=new Set(),bodies=new Set();
  check(s.last!==null||all.length===0,'registry clock absent');
  for(const b of all){
   check(token(b.organismId)&&b.organismId.startsWith(s.worldId+':')&&/^(human|animal):[1-9][0-9]*$/.test(b.organismId.slice(s.worldId.length+1))&&token(b.groupId)&&!orgs.has(b.organismId)&&!groups.has(b.groupId)&&Array.isArray(b.bodyIds)&&b.bodyIds.length>0&&Array.isArray(b.regions),'registry identity');
   orgs.add(b.organismId);groups.add(b.groupId);for(const id of b.bodyIds){check(token(id)&&!bodies.has(id),'registry body reuse');bodies.add(id);}
   const regions=new Set(),mapped=new Set();for(const x of b.regions){check(token(x.regionId)&&token(x.attachmentId)&&b.bodyIds.includes(x.bodyId)&&!regions.has(x.regionId)&&!mapped.has(x.bodyId),'registry region');regions.add(x.regionId);mapped.add(x.bodyId);}
  }
  r.#active=copy(s.active);r.#retired=copy(s.retired);r.#last=copy(s.last);return r;
 }
}
