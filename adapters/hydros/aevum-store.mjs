// AEVUM v1 experimental storage contract. Not compatible with SYNCHRONIA v1's embedded history.
// Provider must implement detached, deterministic prepareCore and validateCore.
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {openSync,closeSync,existsSync} from 'node:fs';
const check=(x,m)=>{if(!x)throw Error('AEVUM: '+m);};
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const token=x=>typeof x==='string'&&x.length>0&&x.length<=256;
const enc=x=>{const s=JSON.stringify(x);check(typeof s==='string'&&Buffer.byteLength(s)<=64*1024*1024,'payload');return s;};
const hash=x=>createHash('sha256').update(x).digest('hex');
const canon=x=>{if(x===null||typeof x==='boolean'||typeof x==='string'||typeof x==='number'&&Number.isFinite(x))return JSON.stringify(x);if(Array.isArray(x))return '['+x.map(canon).join(',')+']';check(x&&Object.getPrototypeOf(x)===Object.prototype,'JSON request');return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canon(x[k])).join(',')+'}';};
const seal=(seq,prior,req,result,head)=>hash(enc([seq,prior,req,result,head]));
export class AevumStore{
 #db;#api;#world;#busy=false;#closed=false;#fault;#archiveEvery;
 constructor(path,api,world,{faultInjection=null,archiveEvery=0}={}){check(faultInjection===null||typeof faultInjection==='function','fault hook');this.#fault=faultInjection;check(nat(archiveEvery),'archive interval');this.#archiveEvery=archiveEvery;check(api?.version===1&&typeof api.validateCore==='function'&&typeof api.prepareCore==='function'&&token(world),'provider/world');this.#api=api;this.#world=world;this.#db=new DatabaseSync(path);try{this.#db.exec('PRAGMA trusted_schema=OFF; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA busy_timeout=5000');}catch(e){this.#db.close();throw e;}}
 static create(path,api,world,core,options){
  check(core?.sequence===0&&api.validateCore(core)===true&&!Object.hasOwn(core,'history'),'initial core');
  const fd=openSync(path,'wx',0o600);closeSync(fd);const s=new this(path,api,world,options);
  try{s.#tx(()=>{s.#db.exec('CREATE TABLE head (id INTEGER PRIMARY KEY CHECK(id=1), world TEXT NOT NULL, seq INTEGER NOT NULL, snapshot TEXT NOT NULL, digest TEXT NOT NULL, genesis TEXT NOT NULL, tip TEXT NOT NULL) STRICT; CREATE TABLE journal (seq INTEGER PRIMARY KEY, request_id TEXT NOT NULL UNIQUE, request TEXT NOT NULL, result TEXT NOT NULL, head_digest TEXT NOT NULL, prior TEXT NOT NULL, tip TEXT NOT NULL) STRICT');const raw=enc(core),d=hash(raw),g=hash(enc([world,d]));s.#db.prepare('INSERT INTO head VALUES (1,?,0,?,?,?,?)').run(world,raw,d,g,g);});return s;}catch(e){s.close();throw e;}
 }
 static open(path,api,world,options){check(existsSync(path),'missing store');const s=new this(path,api,world,options);try{s.audit();return s;}catch(e){s.close();throw e;}}
 #tx(fn){check(!this.#closed&&!this.#busy,'closed/busy');this.#busy=true;try{this.#db.exec('BEGIN IMMEDIATE');try{const r=fn();this.#db.exec('COMMIT');return r;}catch(e){try{this.#db.exec('ROLLBACK');}catch{}throw e;}}finally{this.#busy=false;}}
 #load(){const h=this.#db.prepare('SELECT * FROM head WHERE id=1').get();check(h&&h.world===this.#world&&nat(h.seq)&&hash(h.snapshot)===h.digest,'head integrity');const core=JSON.parse(h.snapshot);check(core.sequence===h.seq&&!Object.hasOwn(core,'history')&&this.#api.validateCore(core)===true,'core validation');if(h.seq===0)check(h.tip===h.genesis&&h.genesis===hash(enc([h.world,h.digest])),'genesis');else{const j=this.#db.prepare('SELECT * FROM journal WHERE seq=?').get(h.seq);check(j&&j.tip===h.tip&&j.head_digest===h.digest&&j.tip===seal(j.seq,j.prior,j.request,j.result,j.head_digest),'tip integrity');}return {h,core};}
 inspect(){return this.#tx(()=>{const {h,core}=this.#load();return {core,digest:h.digest,tip:h.tip};});}
 transact(request){return this.#tx(()=>{
  check(token(request?.id)&&nat(request.expectedSequence),'request');const raw=canon(request);check(Buffer.byteLength(raw)<=1024*1024,'request size');
  const {h,core}=this.#load();const old=this.#db.prepare('SELECT * FROM journal WHERE request_id=?').get(request.id);
  if(old){check(old.seq<=h.seq&&old.tip===seal(old.seq,old.prior,old.request,old.result,old.head_digest),'historical integrity');check(old.request===raw,'request conflict');return {retry:true,result:JSON.parse(old.result)};}
  check(request.expectedSequence===h.seq&&h.seq<Number.MAX_SAFE_INTEGER,'stale sequence');
  const n=this.#api.prepareCore(structuredClone(core),JSON.parse(raw)),seq=h.seq+1;
  check(n?.core?.sequence===seq&&!Object.hasOwn(n.core,'history')&&n.result?.sequence===seq&&this.#api.validateCore(n.core)===true,'prepared core');
  const snapshot=enc(n.core),digest=hash(snapshot),result=enc(n.result),tip=seal(seq,h.tip,raw,result,digest);
  this.#db.prepare('INSERT INTO journal VALUES (?,?,?,?,?,?,?)').run(seq,request.id,raw,result,digest,h.tip,tip);
  this.#fault?.('after-journal');
  const updated=this.#db.prepare('UPDATE head SET seq=?,snapshot=?,digest=?,tip=? WHERE id=1 AND seq=? AND tip=?').run(seq,snapshot,digest,tip,h.seq,h.tip);
  check(Number(updated.changes)===1,'CAS');this.#fault?.('after-head');
  if(this.#archiveEvery&&seq%this.#archiveEvery===0){this.#db.exec('CREATE TABLE IF NOT EXISTS checkpoints (seq INTEGER PRIMARY KEY, snapshot TEXT NOT NULL, digest TEXT NOT NULL, tip TEXT NOT NULL) STRICT');this.#db.prepare('INSERT INTO checkpoints VALUES (?,?,?,?)').run(seq,snapshot,digest,tip);this.#fault?.('after-archive');}return {retry:false,result:JSON.parse(result)};
 });}
 archivedCheckpoint(sequence){return this.#tx(()=>{
  const {h}=this.#load();check(nat(sequence)&&sequence>0&&sequence<=h.seq,'archive sequence');
  const table=this.#db.prepare("SELECT name FROM sqlite_schema WHERE type='table' AND name='checkpoints'").get();check(table,'archive unavailable');
  const a=this.#db.prepare('SELECT * FROM checkpoints WHERE seq=?').get(sequence),j=this.#db.prepare('SELECT * FROM journal WHERE seq=?').get(sequence);
  check(a&&j&&hash(a.snapshot)===a.digest&&a.digest===j.head_digest&&a.tip===j.tip&&j.tip===seal(j.seq,j.prior,j.request,j.result,j.head_digest),'archive integrity');
  const core=JSON.parse(a.snapshot);check(core.sequence===sequence&&this.#api.validateCore(core)===true,'archived core');
  return {version:1,world:h.world,genesis:h.genesis,sequence,tip:a.tip,digest:a.digest,core};
 });}
 exportCheckpoint(){return this.#tx(()=>{
  const {h,core}=this.#load();
  return {version:1,world:h.world,genesis:h.genesis,sequence:h.seq,tip:h.tip,digest:h.digest,core};
 });}
 exportSegment(first,last){return this.#tx(()=>{
  const {h}=this.#load();check(nat(first)&&nat(last)&&first>=1&&last>=first&&last<=h.seq&&last-first<1024,'segment bounds');
  const predecessor=first===1?h.genesis:this.#db.prepare('SELECT tip FROM journal WHERE seq=?').get(first-1)?.tip;
  check(typeof predecessor==='string','segment predecessor');
  const rows=this.#db.prepare('SELECT * FROM journal WHERE seq BETWEEN ? AND ? ORDER BY seq').all(first,last);
  let tip=predecessor,seq=first-1;
  for(const j of rows){const req=JSON.parse(j.request),res=JSON.parse(j.result);check(j.seq===++seq&&j.prior===tip&&req.id===j.request_id&&req.expectedSequence===seq-1&&res.sequence===seq&&j.tip===seal(seq,tip,j.request,j.result,j.head_digest),'segment integrity');tip=j.tip;}
  check(seq===last,'segment coverage');
  return {version:1,world:h.world,genesis:h.genesis,first,last,predecessor,tip,rows:rows.map(r=>({...r}))};
 });}
 audit(){return this.#tx(()=>{const {h}=this.#load();let seq=0,tip=h.genesis;for(const j of this.#db.prepare('SELECT * FROM journal ORDER BY seq').iterate()){const req=JSON.parse(j.request),res=JSON.parse(j.result);check(j.seq===++seq&&j.prior===tip&&req.id===j.request_id&&req.expectedSequence===seq-1&&res.sequence===seq&&j.tip===seal(seq,tip,j.request,j.result,j.head_digest),'journal chain');tip=j.tip;}check(seq===h.seq&&tip===h.tip,'journal coverage');return {sequence:seq,tip};});}
 close(){if(!this.#closed){check(!this.#busy,'busy');this.#db.close();this.#closed=true;}}
}
