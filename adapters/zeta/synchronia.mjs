// SYNCHRONIA candidate v1: read-only correspondence, never a body-position writer.
const check=b=>{if(!b)throw RangeError('SYNCHRONIA invalid binding or observation');};
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const token=x=>typeof x==='string'&&x.length>0&&x.length<=256;
const xyz=x=>Array.isArray(x)&&x.length===3&&x.every(Number.isFinite);
const cmp=(a,b)=>a<b?-1:a>b?1:0;
const copy=x=>structuredClone(x);
function unique(rows){check(Array.isArray(rows));const m=new Map();for(const r of rows){check(token(r?.id)&&!m.has(r.id));m.set(r.id,r);}return m;}
// Explicitly declared aligned axes, metres, common origin except for a horizontal translation.
// NATURA has no authoritative vertical coordinate for humans. Never invent one.
export class Synchronia{
 #scope;#offset;#tolerance;#bindings;
 constructor({worldId,physicalScope,offsetXZ,toleranceM,bindings}){
  check(token(worldId)&&token(physicalScope)&&Array.isArray(offsetXZ)&&offsetXZ.length===2&&offsetXZ.every(Number.isFinite)&&Number.isFinite(toleranceM)&&toleranceM>=0&&toleranceM<=.1&&Array.isArray(bindings)&&bindings.length<=4096);
  this.#scope={worldId,physicalScope};this.#offset=[...offsetXZ];this.#tolerance=toleranceM;
  const actors=new Set(),bodies=new Set(),humans=new Set();
  this.#bindings=bindings.map(b=>{
   check(token(b?.humanId)&&b.humanId.startsWith(worldId+':human:')&&/^[1-9][0-9]*$/.test(b.humanId.slice(worldId.length+7))&&token(b.actorId)&&token(b.bodyId)&&!actors.has(b.actorId)&&!bodies.has(b.bodyId)&&!humans.has(b.humanId));
   actors.add(b.actorId);bodies.add(b.bodyId);humans.add(b.humanId);return {humanId:b.humanId,actorId:b.actorId,bodyId:b.bodyId};
  }).sort((a,b)=>cmp(a.humanId,b.humanId));
 }
 snapshot(){return copy({version:1,...this.#scope,offsetXZ:this.#offset,toleranceM:this.#tolerance,bindings:this.#bindings});}
 static restore(s){check(s?.version===1);return new Synchronia(s);}
 // Caller captures both native observations under one UNIVERSALIS barrier.
 // Physical revision is not a ZETA tick. Both must be supplied, not equated.
 observe({representation,physicalScope,physicalTick,observation}){
  check(representation?.schema===1&&representation.worldId===this.#scope.worldId&&nat(representation.tick)&&physicalTick===representation.tick&&physicalScope===this.#scope.physicalScope&&observation?.domain==='physical-world'&&[3,4,5].includes(observation.schemaVersion)&&nat(observation.revision));
  const people=unique(representation.organisms),actors=unique(observation.actors),bodies=unique(observation.bodies);
  const rows=this.#bindings.map(b=>{
   const human=people.get(b.humanId),actor=actors.get(b.actorId),body=bodies.get(b.bodyId);
   const report={...b,status:'unavailable',reason:null,horizontalErrorM:null,physicalPositionM:null};
   if(!human||human.kind!=='human'){report.reason='human-absent';return report;}
   if(!actor||!body||body.fixed!==false||actor.mechanicalBodyId!==b.bodyId){report.reason='native-binding-missing';return report;}
   if(human.body?.positionFrame!=='natura-world'||!Number.isFinite(human.body.position?.x)||!Number.isFinite(human.body.position?.z)||!xyz(actor.positionM)||!xyz(body.positionM)){report.reason='position-unavailable';return report;}
   const p=human.body.position,x=p.x+this.#offset[0],z=p.z+this.#offset[1];
   const error=Math.max(Math.hypot(x-body.positionM[0],z-body.positionM[2]),Math.hypot(actor.positionM[0]-body.positionM[0],actor.positionM[2]-body.positionM[2]));
   check(Number.isFinite(error));report.horizontalErrorM=error;report.physicalPositionM=[...body.positionM];
   report.status=error<=this.#tolerance?'aligned-horizontal':'divergent';report.reason=report.status==='divergent'?'horizontal-disagreement':null;return report;
  });
  return {version:1,tick:representation.tick,physicalRevision:observation.revision,rows};
 }
 // Advisory only. A matching horizontal position is not contact, visibility, reach or consent.
 participants(input,humanIds){
  check(Array.isArray(humanIds)&&humanIds.length>=2&&humanIds.length<=16&&new Set(humanIds).size===humanIds.length&&humanIds.every(token));
  const r=this.observe(input),rows=humanIds.map(id=>r.rows.find(x=>x.humanId===id)??{humanId:id,status:'unavailable',reason:'unbound'});
  return {tick:r.tick,physicalRevision:r.physicalRevision,status:rows.every(x=>x.status==='aligned-horizontal')?'aligned-horizontal':'blocked',rows};
 }
}
