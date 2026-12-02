// Durable single-owner INCARNATIO candidate. One SQLite row contains both native checkpoints.
// Not a live MOTUS store; never open the same physical world with competing authorities.
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {openSync,closeSync,existsSync} from 'node:fs';
const check=(x,m)=>{if(!x)throw Error('INCARNATIO store: '+m);};
const encode=x=>{const s=JSON.stringify(x);check(typeof s==='string'&&Buffer.byteLength(s)<=64*1024*1024,'checkpoint size');return s;};
const digest=s=>createHash('sha256').update(s,'utf8').digest('hex');
export class DurableIncarnatioStore{
 #db;#api;#closed=false;#busy=false;
 constructor(path,api){check(api?.version===1,'provider');this.#api=api;this.#db=new DatabaseSync(path);try{this.#db.exec('PRAGMA trusted_schema=OFF; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA busy_timeout=5000;');}catch(e){this.#db.close();throw e;}}
 static create(path,api,checkpoint){check(api.validate(checkpoint)&&checkpoint.sequence===0,'initial checkpoint');const raw=encode(checkpoint),fd=openSync(path,'wx',0o600);closeSync(fd);const s=new this(path,api);try{s.#tx(()=>{s.#db.exec('CREATE TABLE head (id INTEGER PRIMARY KEY CHECK(id=1), digest TEXT NOT NULL, snapshot TEXT NOT NULL) STRICT');s.#db.prepare('INSERT INTO head VALUES (1,?,?)').run(digest(raw),raw);});return s;}catch(e){s.close();throw e;}}
 static open(path,api){check(existsSync(path),'file absent');const s=new this(path,api);try{s.inspect();return s;}catch(e){s.close();throw e;}}
 #tx(fn){check(!this.#closed&&!this.#busy,'closed/busy');this.#busy=true;try{this.#db.exec('BEGIN IMMEDIATE');try{const x=fn();this.#db.exec('COMMIT');return x;}catch(e){try{this.#db.exec('ROLLBACK');}catch{}throw e;}}finally{this.#busy=false;}}
 #load(){const h=this.#db.prepare('SELECT digest,snapshot FROM head WHERE id=1').get();check(h&&digest(h.snapshot)===h.digest&&Buffer.byteLength(h.snapshot)<=64*1024*1024,'integrity');const checkpoint=JSON.parse(h.snapshot);check(this.#api.validate(checkpoint),'checkpoint');return {digest:h.digest,checkpoint};}
 inspect(){return this.#tx(()=>this.#load());}
 transact(request){return this.#tx(()=>{const h=this.#load(),n=this.#api.prepare(h.checkpoint,request);if(!n.retry){const raw=encode(n.checkpoint),r=this.#db.prepare('UPDATE head SET digest=?,snapshot=? WHERE id=1 AND digest=?').run(digest(raw),raw,h.digest);check(Number(r.changes)===1,'CAS');}return {retry:n.retry,result:n.result};});}
 close(){if(!this.#closed){check(!this.#busy,'busy');this.#db.close();this.#closed=true;}}
}
