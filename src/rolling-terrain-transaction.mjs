// Cross-provider coordination only. The injected native step and compaction
// planner own physics; the projection provider owns geometry. Store owns CAS.
const check=(v,m)=>{if(!v)throw Error('ROLLING TERRAIN TRANSACTION: '+m);};
const fields=['rollingLossUJ','compactionUJ','otherLossUJ'];
const emptyTotals=()=>Object.fromEntries(fields.map(k=>[k,'0']));
export function initializeRollingTerrain(store,vehicleKey,state){
 check(state?.revision===0,'genesis revision');return store.transact(t=>{
  const old=t.get(vehicleKey);if(old){check(old.value.state.revision+1===old.revision,'stored revision');return false;}
  t.put(vehicleKey,0,{state,lastCompaction:null,totals:emptyTotals()});return true;
 });
}
function stageRollingTerrain(t,{vehicleKey,command,step,project,plan,baseColumn,cellKey,policy}={}){
 check([step,project,plan,baseColumn,cellKey].every(f=>typeof f==='function'),'providers');
  const old=t.get(vehicleKey);check(old&&old.value.state.revision+1===old.revision,'vehicle checkpoint');
  const prior=old.value,r=step(prior.state,command);
  if(!r.accepted)return {accepted:false,reason:r.reason,receipt:null,compaction:null,changes:[]};
  if(r.retry){check(prior.lastCompaction,'missing committed partition');return {accepted:true,retry:true,receipt:r.receipt,compaction:prior.lastCompaction,changes:[]};}
  check(r.state.revision===old.value.state.revision+1,'native revision');
  const reads=new Map(),keys=new Set();
  const readColumn=(i,j)=>{
   const k=cellKey(i,j);check(k!==vehicleKey&&!keys.has(k),'cell key collision');keys.add(k);
   const before=t.get(k),base=baseColumn(i,j);check(base&&Number.isFinite(base.porosity),'base column');
   if(before)check(Number.isFinite(before.value.porosity)&&before.value.porosity>=0&&before.value.porosity<=base.porosity,'stored column');
   const column={...base,porosity:before?.value.porosity??base.porosity};reads.set(`${i}:${j}`,{k,before,column});return column;
  };
  const {changes,...summary}=plan({...policy,motion:r.receipt.motion,projections:project(r.receipt),readColumn});
  check(Array.isArray(changes)&&fields.every(k=>Number.isSafeInteger(summary[k])&&summary[k]>=0)&&summary.compactionUJ+summary.otherLossUJ===summary.rollingLossUJ,'partition receipt');
  const updated=new Set();let sum=0;
  for(const c of changes){const id=`${c.i}:${c.j}`,row=reads.get(id);check(row&&!updated.has(id)&&c.porosityBefore===row.column.porosity&&Number.isFinite(c.porosityAfter)&&c.porosityAfter>=0&&c.porosityAfter<c.porosityBefore&&Number.isSafeInteger(c.workUJ)&&c.workUJ>0,'change receipt');updated.add(id);sum+=c.workUJ;t.put(row.k,row.before?.revision??0,{porosity:c.porosityAfter});}
  check(sum===summary.compactionUJ,'cell work receipt');
  const totals=Object.fromEntries(fields.map(k=>{check(typeof prior.totals[k]==='string'&&/^\d{1,32}$/.test(prior.totals[k]),'partition totals');return [k,(BigInt(prior.totals[k])+BigInt(summary[k])).toString()];}));
  check(BigInt(totals.compactionUJ)+BigInt(totals.otherLossUJ)===BigInt(totals.rollingLossUJ),'aggregate partition');
  t.put(vehicleKey,old.revision,{state:r.state,lastCompaction:summary,totals});
  return {accepted:true,retry:false,receipt:r.receipt,compaction:summary,changes,totals};
 }
export function commitRollingTerrain({store,...event}={}){
 check(store,'store');return store.transact(t=>stageRollingTerrain(t,event));
}
// Caller supplies causal order. Native refusals are nonmutating outcomes; any
// thrown error aborts the whole batch. No hidden event scheduler or time merge.
export function commitRollingTerrainBatch({store,events}={}){
 check(store&&Array.isArray(events)&&events.length>0&&events.length<=64,'batch budget');
 return store.transact(t=>Array.from(events,event=>stageRollingTerrain(t,event)));
}
