// COUPLING: explicit synchronous key-level transactions, SQLite adapter (Node).
// No native physics or implicit scheduler. A callback is one causal commit.
import {DatabaseSync} from 'node:sqlite';
import {encodeCheckpointValue} from './persistentia.mjs';
const check=(v,m)=>{if(!v)throw new Error('SPARSE CHECKPOINT: '+m);};
const keyOf=k=>{check(typeof k==='string'&&k.length>0&&k.length<=256,'key');return k;};
const MAX_RECORD_BYTES=262144;
const encode=value=>{const s=encodeCheckpointValue(value);check(Buffer.byteLength(s)<=MAX_RECORD_BYTES,'record size');return s;};
export class SparseCheckpointStore{
 #db;#get;#insert;#update;#busy=false;#closed=false;
 constructor(path,{cacheKiB=4096,maxKeys=16384,maxBytes=8388608}={}){
  check(typeof path==='string'&&Number.isInteger(cacheKiB)&&cacheKiB>=64&&cacheKiB<=65536&&Number.isInteger(maxKeys)&&maxKeys>=1&&maxKeys<=65536&&Number.isSafeInteger(maxBytes)&&maxBytes>=1024&&maxBytes<=67108864,'options');
  Object.defineProperties(this,{maxKeys:{value:maxKeys,enumerable:true},maxBytes:{value:maxBytes,enumerable:true}});
  const db=new DatabaseSync(path);this.#db=db;
  try{db.exec(`PRAGMA trusted_schema=OFF; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA busy_timeout=1000; PRAGMA cache_size=-${cacheKiB}; PRAGMA wal_autocheckpoint=1000; PRAGMA journal_size_limit=4194304; CREATE TABLE IF NOT EXISTS sparse_checkpoint_v1 (key TEXT PRIMARY KEY, revision INTEGER NOT NULL, value TEXT NOT NULL) STRICT, WITHOUT ROWID;`);
   this.#get=db.prepare('SELECT revision,CASE WHEN length(CAST(value AS BLOB))<=262144 THEN value ELSE NULL END AS value FROM sparse_checkpoint_v1 WHERE key=?');
   this.#insert=db.prepare('INSERT INTO sparse_checkpoint_v1(key,revision,value) VALUES (?,?,?)');
   this.#update=db.prepare('UPDATE sparse_checkpoint_v1 SET revision=?,value=? WHERE key=? AND revision=?');
  }catch(e){db.close();throw e;}
 }
 transact(fn){
  check(!this.#busy&&!this.#closed&&typeof fn==='function','busy, closed or callback');this.#busy=true;
  let open=false,began=false,failed=false;const seen=new Map(),dirty=new Set();let reads=0,logicalWrites=0,retainedBytes=0;
  const assertOpen=()=>check(open,'expired transaction');
  try{
   this.#db.exec('BEGIN IMMEDIATE');began=true;open=true;
   const guarded=fn=>(...args)=>{assertOpen();try{return fn(...args);}catch(e){failed=true;throw e;}};
   const tx=Object.freeze({
    get:guarded(key=>{key=keyOf(key);if(!seen.has(key)){check(seen.size<this.maxKeys,'key budget');const row=this.#get.get(key);reads++;
     if(row)check(Number.isSafeInteger(row.revision)&&row.revision>0&&typeof row.value==='string','stored record');
     const bytes=row?Buffer.byteLength(row.value):0;check(retainedBytes+bytes<=this.maxBytes,'byte budget');retainedBytes+=bytes;
     seen.set(key,{baseRevision:row?.revision??0,current:row??null,bytes});}
     const row=seen.get(key).current;return row?{revision:row.revision,value:JSON.parse(row.value)}:null;}),
    put:guarded((key,expectedRevision,value)=>{key=keyOf(key);check(seen.has(key),'read required');const entry=seen.get(key),prior=entry.current?.revision??0;check(Number.isSafeInteger(expectedRevision)&&expectedRevision===prior&&prior<Number.MAX_SAFE_INTEGER,'revision conflict');const raw=encode(value);
     if(entry.current?.value===raw)return prior;
     const bytes=Buffer.byteLength(raw);check(retainedBytes-entry.bytes+bytes<=this.maxBytes,'byte budget');retainedBytes+=bytes-entry.bytes;entry.bytes=bytes;entry.current={revision:prior+1,value:raw};dirty.add(key);logicalWrites++;return prior+1;})
   });
   const value=fn(tx);if(value&&typeof value.then==='function'){Promise.resolve(value).catch(()=>{});throw Error('SPARSE CHECKPOINT: async transaction unsupported');}check(!failed,'transaction poisoned');open=false;
   // Flush one final record per dirty key; logical revisions still advance for every
   // accepted change. No intermediate checkpoint is exposed outside the transaction.
   for(const key of dirty){const {baseRevision,current}=seen.get(key);if(baseRevision===0)this.#insert.run(key,current.revision,current.value);else check(this.#update.run(current.revision,current.value,key,baseRevision).changes===1,'compare-and-swap');}
   this.#db.exec('COMMIT');began=false;return {value,reads,writes:dirty.size,logicalWrites};
  }catch(e){open=false;if(began)this.#db.exec('ROLLBACK');throw e;}finally{this.#busy=false;}
 }
 close(){check(!this.#busy,'busy');if(!this.#closed){this.#db.close();this.#closed=true;}}
}
