// COUPLING: explicit synchronous key-level transactions, SQLite adapter (Node).
// No native physics or implicit scheduler. A callback is one causal commit.
import {DatabaseSync} from 'node:sqlite';
import {encodeCheckpointValue} from './persistentia.mjs';
const check=(v,m)=>{if(!v)throw new Error('SPARSE CHECKPOINT: '+m);};
const keyOf=k=>{check(typeof k==='string'&&k.length>0&&k.length<=256,'key');return k;};
const encode=value=>{const s=encodeCheckpointValue(value);check(typeof s==='string'&&s.length<=262144,'record size');return s;};
export class SparseCheckpointStore{
 #db;#get;#insert;#update;#busy=false;#closed=false;
 constructor(path,{cacheKiB=4096,maxKeys=16384}={}){
  check(typeof path==='string'&&Number.isInteger(cacheKiB)&&cacheKiB>=64&&cacheKiB<=65536&&Number.isInteger(maxKeys)&&maxKeys>=1&&maxKeys<=65536,'options');
  this.maxKeys=maxKeys;Object.defineProperty(this,'maxKeys',{writable:false,configurable:false});
  const db=new DatabaseSync(path);this.#db=db;
  try{db.exec(`PRAGMA trusted_schema=OFF; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA busy_timeout=1000; PRAGMA cache_size=-${cacheKiB}; PRAGMA wal_autocheckpoint=1000; PRAGMA journal_size_limit=4194304; CREATE TABLE IF NOT EXISTS sparse_checkpoint_v1 (key TEXT PRIMARY KEY, revision INTEGER NOT NULL, value TEXT NOT NULL) STRICT, WITHOUT ROWID;`);
   this.#get=db.prepare('SELECT revision,value FROM sparse_checkpoint_v1 WHERE key=?');
   this.#insert=db.prepare('INSERT INTO sparse_checkpoint_v1(key,revision,value) VALUES (?,1,?)');
   this.#update=db.prepare('UPDATE sparse_checkpoint_v1 SET revision=revision+1,value=? WHERE key=? AND revision=?');
  }catch(e){db.close();throw e;}
 }
 transact(fn){
  check(!this.#busy&&!this.#closed&&typeof fn==='function','busy, closed or callback');this.#busy=true;
  let open=false,began=false;const seen=new Map();let writes=0,reads=0;
  const assertOpen=()=>check(open,'expired transaction');
  try{
   this.#db.exec('BEGIN IMMEDIATE');began=true;open=true;
   const tx=Object.freeze({
    get:key=>{assertOpen();key=keyOf(key);if(!seen.has(key)){check(seen.size<this.maxKeys,'key budget');const row=this.#get.get(key);reads++;seen.set(key,row??null);}const row=seen.get(key);return row?{revision:row.revision,value:JSON.parse(row.value)}:null;},
    put:(key,expectedRevision,value)=>{assertOpen();key=keyOf(key);check(seen.has(key),'read required');const before=seen.get(key),prior=before?.revision??0;check(Number.isSafeInteger(expectedRevision)&&expectedRevision===prior&&prior<Number.MAX_SAFE_INTEGER,'revision conflict');const raw=encode(value);
     if(before?.value===raw)return prior;
     if(prior===0)this.#insert.run(key,raw);else check(this.#update.run(raw,key,prior).changes===1,'compare-and-swap');
     seen.set(key,{revision:prior+1,value:raw});writes++;return prior+1;
    }
   });
   const value=fn(tx);if(value&&typeof value.then==='function'){Promise.resolve(value).catch(()=>{});throw Error('SPARSE CHECKPOINT: async transaction unsupported');}open=false;this.#db.exec('COMMIT');began=false;return {value,reads,writes};
  }catch(e){open=false;if(began)this.#db.exec('ROLLBACK');throw e;}finally{this.#busy=false;}
 }
 close(){check(!this.#busy,'busy');if(!this.#closed){this.#db.close();this.#closed=true;}}
}
