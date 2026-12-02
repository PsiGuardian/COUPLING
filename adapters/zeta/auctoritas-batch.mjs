// ZC-03 pilot: measured shared-mechanics root poses, no independent solver.
// Identity and axis-aligned frame calibration are explicitly host-declared.
const check=b=>{if(!b)throw RangeError('AUCTORITAS shared observation boundary');};
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const token=x=>typeof x==='string'&&x.length>0&&x.length<=256;
const vec=x=>Array.isArray(x)&&x.length===3&&x.every(Number.isFinite);
export function sharedLocomotionBatch({representation:v,observation:o,locomotion,bindings,scope,offsetM,calibrated}){
 check(v?.schema===1&&token(v.worldId)&&nat(v.tick)&&Array.isArray(v.organisms)&&o?.version===1&&o.coordinateFrame==='native-cinematica-world'&&nat(o.revision)&&Array.isArray(o.roster)&&Array.isArray(o.bodies)&&token(scope)&&vec(offsetM)&&calibrated===true&&Array.isArray(bindings)&&bindings.length===v.organisms.length&&locomotion?.version===1&&locomotion.tick===v.tick-1&&Array.isArray(locomotion.intents));
 check(o.stamp===null?v.tick===0&&o.revision===0:o.stamp?.barrier===v.tick&&o.stamp.revision===o.revision);
 check(o.revision>locomotion.revision&&(locomotion.worldId===null||locomotion.worldId===v.worldId&&locomotion.scope===scope));
 const unique=(rows,key)=>{const m=new Map();for(const r of rows){check(token(r[key])&&!m.has(r[key]));m.set(r[key],r);}return m;};
 const organisms=unique(v.organisms,'id'),groups=unique(o.roster,'id'),bodies=unique(o.bodies,'id'),byOrganism=unique(bindings,'organismId'),intents=unique(locomotion.intents,'organismId');
 check(new Set(bindings.map(b=>b.groupId)).size===bindings.length&&new Set(bindings.map(b=>b.bodyId)).size===bindings.length);
 const rows=[];
 for(const [id,r] of organisms){
  const b=byOrganism.get(id),g=groups.get(b?.groupId),body=bodies.get(b?.bodyId);
  check(b&&g&&Array.isArray(g.bodyIds)&&g.bodyIds.includes(b.bodyId)&&body?.fixed===false&&vec(body.positionM)&&['human','animal'].includes(r.kind));
  const [x,y,z]=body.positionM.map((n,i)=>n+offsetM[i]),intent=intents.get(id);
  // Shared solver receipts do not yet correlate a cognitive intention with a
  // locomotion controller. Preserve the observed pose without claiming admission.
  rows.push({organismId:id,actorId:g.id,bodyId:body.id,position:r.kind==='human'?{x,z}:{x,y,z},command:intent?{intentId:intent.id,admission:'unobserved',status:'unobserved',commandId:null,expectedRevision:null}:null});
 }
 return {schema:1,worldId:v.worldId,scope,tick:v.tick,revision:o.revision,frame:'natura-world',rows};
}
