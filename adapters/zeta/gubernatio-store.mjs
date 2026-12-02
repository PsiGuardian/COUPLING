// GUBERNATIO B: a single durable head for isolated MOTUS candidates.
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {openSync,closeSync,existsSync} from 'node:fs';
import {prepareMotusTick,validateMotusBundle} from './motus-bundle.mjs';
const check=b=>{if(!b)throw Error('GUBERNATIO durable checkpoint');};
const id=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,95}$/.test(x);
const digest=x=>createHash('sha256').update(x,'utf8').digest('hex');
const hash=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x);
function encode(x){const s=JSON.stringify(x);check(typeof s==='string'&&Buffer.byteLength(s)<=64*1024*1024);return s;}
function connect(path){const db=new DatabaseSync(path);try{db.exec('PRAGMA trusted_schema=OFF; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA busy_timeout=5000;');return db;}catch(e){db.close();throw e;}}
export class DurableMotusStore{
 #db;#deps;#closed=false;#busy=false;
 constructor(db,deps){this.#db=db;this.#deps=deps;}
 static create(path,initial,deps){
  check(validateMotusBundle(initial,deps));const raw=encode(initial);const fd=openSync(path,'wx',0o600);closeSync(fd);
  const x=new this(connect(path),deps);
  try{x.#tx(()=>{x.#db.exec('CREATE TABLE head (id INTEGER PRIMARY KEY CHECK(id=1), digest TEXT NOT NULL, snapshot TEXT NOT NULL) STRICT; CREATE TABLE receipts (seq INTEGER PRIMARY KEY, requestId TEXT UNIQUE NOT NULL, request TEXT NOT NULL, result TEXT NOT NULL) STRICT;');x.#db.prepare('INSERT INTO head VALUES (1,?,?)').run(digest(raw),raw);});return x;}catch(e){x.close();throw e;}
 }
 static open(path,deps){check(existsSync(path));const x=new this(connect(path),deps);try{x.inspect();return x;}catch(e){x.close();throw e;}}
 #tx(fn){check(!this.#closed&&!this.#busy);this.#busy=true;try{this.#db.exec('BEGIN IMMEDIATE');try{const result=fn();this.#db.exec('COMMIT');return result;}catch(e){try{this.#db.exec('ROLLBACK');}catch{}throw e;}}finally{this.#busy=false;}}
 #load(){
  const h=this.#db.prepare('SELECT digest,snapshot FROM head WHERE id=1').get();check(h&&hash(h.digest)&&Buffer.byteLength(h.snapshot)<=64*1024*1024&&digest(h.snapshot)===h.digest);
  const checkpoint=JSON.parse(h.snapshot);check(validateMotusBundle(checkpoint,this.#deps));
  const tail=this.#db.prepare('SELECT result FROM receipts ORDER BY seq DESC LIMIT 1').get();
  if(tail){const r=JSON.parse(tail.result);check(r.afterDigest===h.digest&&r.tick===checkpoint.tick&&r.revision===checkpoint.revision);}
  return {digest:h.digest,checkpoint};
 }
 inspect(){return this.#tx(()=>this.#load());}
 advance({requestId,expectedDigest,command=null,acquisitions=[],intakes=[]}={}){
  check(id(requestId)&&hash(expectedDigest)&&(command===null||command?.kind==='advance'));
  check(Array.isArray(acquisitions)&&Array.isArray(intakes));const request=encode({requestId,expectedDigest,command,...(acquisitions.length?{acquisitions}:{}),...(intakes.length?{intakes}:{})});
  return this.#tx(()=>{
   const head=this.#load(),prior=this.#db.prepare('SELECT request,result FROM receipts WHERE requestId=?').get(requestId);
   if(prior){check(prior.request===request);return JSON.parse(prior.result);}
   check(expectedDigest===head.digest);
   const candidate=prepareMotusTick(head.checkpoint,this.#deps,command,{acquisitions,intakes});
   const cp=candidate.checkpoint;check(candidate.expected.tick===head.checkpoint.tick&&candidate.expected.revision===head.checkpoint.revision&&cp.tick===head.checkpoint.tick+1&&cp.revision===head.checkpoint.revision+(head.checkpoint.tick===0?0:1+(candidate.navigation.admissions??[]).filter(r=>r.command).length+(candidate.acquisitions??[]).length+(candidate.intakes??[]).length)&&cp.navigationProfile===head.checkpoint.navigationProfile&&cp.metabolicProfile===head.checkpoint.metabolicProfile&&validateMotusBundle(cp,this.#deps));
   const raw=encode(cp),afterDigest=digest(raw),result={requestId,beforeDigest:head.digest,afterDigest,tick:cp.tick,revision:cp.revision,nativeReceiptId:candidate.receipt?.id??null,mechanical:candidate.mechanical,navigation:candidate.navigation,...(candidate.metabolic!==undefined?{metabolic:candidate.metabolic,intakes:candidate.intakes}:{}),...(candidate.acquisitions!==undefined?{acquisitions:candidate.acquisitions}:{})};
   const changed=this.#db.prepare('UPDATE head SET digest=?,snapshot=? WHERE id=1 AND digest=?').run(afterDigest,raw,head.digest);check(changed.changes===1);
   this.#db.prepare('INSERT INTO receipts (requestId,request,result) VALUES (?,?,?)').run(requestId,request,encode(result));
   return result;
  });
 }
 close(){check(!this.#busy);if(!this.#closed){this.#db.close();this.#closed=true;}}
}
