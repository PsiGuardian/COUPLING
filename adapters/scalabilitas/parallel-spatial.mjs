// CPU parallelism for immutable spatial reads only. Node worker_threads adapter.
import {Worker} from 'node:worker_threads';
import {SpatialIndex} from '../../src/scalabilitas.mjs';
const check=b=>{if(!b)throw RangeError('SCALABILITAS parallel query');};
export async function parallelSpatialQueries(rows,queries,{workers=2,cellSize=4}={}){
 check(Number.isSafeInteger(workers)&&workers>=1&&workers<=8&&Array.isArray(queries)&&queries.length<=10000&&Array.isArray(rows)&&rows.length<=100000);
 const snapshot=structuredClone(rows),tasks=structuredClone(queries),ids=new Set();
 for(const q of tasks){check(typeof q?.id==='string'&&q.id.length>0&&q.id.length<=256&&!ids.has(q.id)&&Array.isArray(q.center)&&q.center.length===3&&Array.from(q.center).every(Number.isFinite)&&Number.isFinite(q.radius)&&q.radius>=0);ids.add(q.id);}
 if(tasks.length===0)return [];
 const count=Math.min(workers,tasks.length);
 if(count===1){const index=new SpatialIndex(snapshot,{cellSize});return tasks.map(q=>({id:q.id,matches:index.within(q.center,q.radius)}));}
 const jobs=[],active=[];
 try{
  for(let i=0;i<count;i++){
   const first=Math.floor(i*tasks.length/count),last=Math.floor((i+1)*tasks.length/count),batch=tasks.slice(first,last);
   const w=new Worker(new URL('./spatial-worker.mjs',import.meta.url),{workerData:{rows:snapshot,queries:batch,cellSize}});active.push(w);
   jobs.push(new Promise((resolve,reject)=>{
    let reply=null;
    w.once('message',r=>{reply=r;});
    w.once('error',reject);
    w.once('exit',code=>{if(code!==0||!Array.isArray(reply)||reply.length!==batch.length||reply.some((r,j)=>r?.id!==batch[j].id||!Array.isArray(r.matches)))reject(Error('SCALABILITAS worker failure'));else resolve(reply);});
   }));
  }
  return (await Promise.all(jobs)).flat();
 }finally{await Promise.allSettled(active.map(w=>w.terminate()));}
}
