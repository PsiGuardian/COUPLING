// COUPLING: explicit synchronous key-level transactions, SQLite adapter (Node).
// No native physics or implicit scheduler. A callback is one causal commit.
import {DatabaseSync} from 'node:sqlite';
import {createSparseRecords,syncResult} from './sparse-records.mjs';
const check=(v,m)=>{if(!v)throw new Error('SPARSE CHECKPOINT: '+m);};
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
  let began=false,records;
  try{
   this.#db.exec('BEGIN IMMEDIATE');began=true;
   records=createSparseRecords({load:key=>this.#get.get(key),maxKeys:this.maxKeys,maxBytes:this.maxBytes});
   const value=syncResult(fn(records.tx));const {rows,...counts}=records.finish();
   for(const {key,baseRevision,current} of rows){if(baseRevision===0)this.#insert.run(key,current.revision,current.value);else check(this.#update.run(current.revision,current.value,key,baseRevision).changes===1,'compare-and-swap');}
   this.#db.exec('COMMIT');began=false;return {value,...counts};
  }catch(e){records?.abort();if(began)this.#db.exec('ROLLBACK');throw e;}finally{this.#busy=false;}
 }
 close(){check(!this.#busy,'busy');if(!this.#closed){this.#db.close();this.#closed=true;}}
}
