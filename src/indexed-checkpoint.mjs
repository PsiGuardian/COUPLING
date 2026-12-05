// Browser key-level transactions. No Node imports, no simulation scheduler.
import {createSparseRecords,sparseLimits,syncResult} from './sparse-records.mjs';
import {utf8Length} from './checkpoint-value.mjs';
const check=(v,m)=>{if(!v)throw Error('INDEXED CHECKPOINT: '+m);};
const keyOf=k=>{check(typeof k==='string'&&k.length>0&&k.length<=256,'key');return k;};
const STORE='sparse_checkpoint_v1';
export class IndexedCheckpointStore{
 #db;#closed=false;
 constructor(db,{maxKeys=16384,maxBytes=8388608}={}){sparseLimits(maxKeys,maxBytes);this.#db=db;Object.defineProperties(this,{maxKeys:{value:maxKeys},maxBytes:{value:maxBytes}});db.onversionchange=()=>this.close();}
 static open(name,{indexedDB=globalThis.indexedDB,...options}={}){
  check(typeof name==='string'&&name.length>0&&name.length<=256&&indexedDB,'open options');sparseLimits(options.maxKeys??16384,options.maxBytes??8388608);
  return new Promise((resolve,reject)=>{const req=indexedDB.open(name,1);req.onupgradeneeded=()=>{req.result.createObjectStore(STORE);};req.onerror=()=>reject(req.error);let blocked=false;req.onblocked=()=>{blocked=true;reject(Error('INDEXED CHECKPOINT: blocked upgrade'));};req.onsuccess=()=>{if(blocked)req.result.close();else resolve(new IndexedCheckpointStore(req.result,options));};});
 }
 transact(keys,fn){return this.transactPrepared(keys,()=>[],fn);}
 // prepare is a pure synchronous read-only callback inside the same transaction;
 // it declares additional keys. apply sees the same snapshot and stages CAS writes.
 transactPrepared(keys,prepare,apply){
  check(!this.#closed&&Array.isArray(keys)&&typeof prepare==='function'&&typeof apply==='function','transaction options');
  return new Promise((resolve,reject)=>{
   let tx;try{tx=this.#db.transaction(STORE,'readwrite',{durability:'strict'});}catch(e){reject(e);return;}
   const os=tx.objectStore(STORE),loaded=new Map();let error=null,result,records=null,bytes=0;
   const fail=e=>{error??=e;records?.abort();try{tx.abort();}catch{};};
   tx.onabort=()=>reject(error??tx.error??Error('INDEXED CHECKPOINT: aborted'));tx.onerror=()=>{error??=tx.error;};
   tx.oncomplete=()=>{if(error||!result)reject(error??Error('INDEXED CHECKPOINT: incomplete'));else resolve(result);};
   const read=(requested,done)=>{
    try{check(Array.isArray(requested)&&requested.length<=this.maxKeys,'key budget');const missing=[...new Set(requested.map(keyOf))].filter(k=>!loaded.has(k));check(loaded.size+missing.length<=this.maxKeys,'key budget');
     let offset=0;
     // Bound outstanding requests as well as retained data. Each wave is issued
     // inside the preceding IDB event, not an arbitrary awaited callback.
     const wave=()=>{
      if(error)return;
      if(offset===missing.length){done();return;}
      const end=Math.min(offset+128,missing.length);let left=end-offset;
      for(;offset<end;offset++){const k=missing[offset],q=os.get(k);q.onsuccess=()=>{if(error)return;try{const row=q.result??null;if(row){check(typeof row.value==='string'&&Number.isSafeInteger(row.revision)&&row.revision>0,'stored record');const n=utf8Length(row.value);check(n<=262144&&bytes+n<=this.maxBytes,'byte budget');bytes+=n;}loaded.set(k,row);if(--left===0)wave();}catch(e){fail(e);}};q.onerror=()=>fail(q.error);}
     };wave();
    }catch(e){fail(e);}
   };
   const load=k=>{check(loaded.has(k),'undeclared key');return loaded.get(k);};
   const finish=()=>{try{records=createSparseRecords({load,maxKeys:this.maxKeys,maxBytes:this.maxBytes});const value=syncResult(apply(records.tx));const {rows,...counts}=records.finish();for(const {key,current} of rows){const q=os.put(current,key);q.onerror=()=>fail(q.error);}result={value,...counts,reads:loaded.size};}catch(e){fail(e);}};
   read(keys,()=>{try{const view=createSparseRecords({load,maxKeys:this.maxKeys,maxBytes:this.maxBytes});let extra;try{extra=syncResult(prepare(Object.freeze({get:view.tx.get})));view.finish();}finally{view.abort();}read(extra,finish);}catch(e){fail(e);}});
  });
 }
 close(){if(!this.#closed){this.#closed=true;this.#db.close();}}
}
