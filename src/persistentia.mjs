// PERSISTENTIA: one private envelope of native checkpoints, not replacement state.
import {createHash} from 'node:crypto';
const check=b=>{if(!b)throw Error('PERSISTENTIA invalid checkpoint');};
const id=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,95}$/.test(x);
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const semver=x=>typeof x==='string'&&/^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$/.test(x);
const maxBytes=64*1024*1024;
function json(x,depth=0,seen=new Set()){
 check(depth<=128);
 if(x===null||typeof x==='boolean'||typeof x==='string'||typeof x==='number'&&Number.isFinite(x))return;
 check(x&&typeof x==='object'&&!seen.has(x));seen.add(x);
 if(Array.isArray(x)){check(Object.keys(x).length===x.length);for(let i=0;i<x.length;i++){check(Object.hasOwn(x,i));json(x[i],depth+1,seen);}}
 else{check([Object.prototype,null].includes(Object.getPrototypeOf(x)));for(const k of Object.keys(x))json(x[k],depth+1,seen);}
 seen.delete(x);
}
export function encodeCheckpointValue(x){json(x);const s=JSON.stringify(x);check(Buffer.byteLength(s)<=maxBytes);return s;}
const digest=s=>createHash('sha256').update(s,'utf8').digest('hex');
const copy=x=>JSON.parse(encodeCheckpointValue(x));
function specs(ports){
 check(Array.isArray(ports)&&ports.length>0&&ports.length<=256);
 const rows=Array.from(ports,p=>{check(id(p?.id)&&semver(p.version)&&typeof p.capture==='function'&&typeof p.restore==='function'&&typeof p.validate==='function');return p;});
 check(new Set(rows.map(p=>p.id)).size===rows.length);return rows;
}
// Host must hold a quiescent barrier for the full capture. Two barrier reads reject observed drift.
export function captureBundle({scope,ports,readBarrier}){
 check(id(scope)&&typeof readBarrier==='function');
 const rows=specs(ports),before=readBarrier();check(nat(before));
 const components=rows.map(p=>{const state=copy(p.capture());check(p.validate(state,before)===true);return {id:p.id,version:p.version,state};});
 check(readBarrier()===before);
 const payload={schema:1,scope,barrier:before,components};return {payload,sha256:digest(encodeCheckpointValue(payload))};
}
export function verifyBundle(bundle,{scope,ports}){
 check(id(scope)&&bundle&&typeof bundle.sha256==='string'&&/^[0-9a-f]{64}$/.test(bundle.sha256));
 const payload=copy(bundle.payload),rows=specs(ports);
 check(digest(encodeCheckpointValue(payload))===bundle.sha256&&payload.schema===1&&payload.scope===scope&&nat(payload.barrier)&&Array.isArray(payload.components)&&payload.components.length===rows.length);
 for(let i=0;i<rows.length;i++){const p=rows[i],c=payload.components[i];check(c?.id===p.id&&c.version===p.version&&p.validate(c.state,payload.barrier)===true);}
 return payload;
}
// All restore callbacks must construct isolated instances. No live instance is replaced here.
// Ordered dependencies are explicit. Publish the returned aggregate only after all checks pass.
export function restoreBundle(bundle,options){
 const p=verifyBundle(bundle,options),staged=new Map();
 for(let i=0;i<options.ports.length;i++){const port=options.ports[i],c=p.components[i],instance=port.restore(copy(c.state),new Map(staged),p.barrier);check(instance!==null&&instance!==undefined&&typeof instance.then!=='function');staged.set(port.id,instance);}
 if(options.validateRestored!==undefined){check(typeof options.validateRestored==='function'&&options.validateRestored(new Map(staged),p.barrier)===true);}
 return {scope:p.scope,barrier:p.barrier,instances:staged};
}
// One atomic durable store, with the same fsync/rename contract as TRANSACTIO.
export function saveBundle(store,bundle,options){
 check(typeof store?.load==='function'&&typeof store.commit==='function');
 const p=verifyBundle(bundle,options),old=store.load();
 if(old?.payload){const prior=verifyBundle(old,options);check(p.barrier>=prior.barrier);if(p.barrier===prior.barrier)check(old.sha256===bundle.sha256);}
 else check(old?.version===1&&Array.isArray(old.entries)&&old.entries.length===0);
 const result=store.commit(copy(bundle));check(!result||typeof result.then!=='function');
 return {scope:p.scope,barrier:p.barrier,sha256:bundle.sha256};
}

// Explicit, one-step migration per component. Native validators own the old and new schemas.
export function migrateBundle(bundle,{from,to,migrations}){
 const old=verifyBundle(bundle,from),ports=specs(to.ports);
 check(to.scope===from.scope&&ports.length===old.components.length&&Array.isArray(migrations)&&migrations.length<=ports.length);
 const table=new Map();
 for(const m of migrations){check(id(m?.id)&&semver(m.from)&&semver(m.to)&&m.from!==m.to&&typeof m.migrate==='function'&&!table.has(m.id));table.set(m.id,m);}
 const components=old.components.map((c,i)=>{
  const p=ports[i],m=table.get(c.id);check(p.id===c.id);
  if(p.version===c.version){check(!m);return c;}
  check(m&&m.from===c.version&&m.to===p.version);table.delete(c.id);
  return {id:c.id,version:p.version,state:copy(m.migrate(copy(c.state)))};
 });
 check(table.size===0);
 const payload={schema:1,scope:old.scope,barrier:old.barrier,components};
 const migrated={payload,sha256:digest(encodeCheckpointValue(payload))};verifyBundle(migrated,to);return migrated;
}
// Archive migration writes a separate destination. Never overwrite the source checkpoint.
export function saveMigratedBundle(store,bundle,options){
 check(typeof store?.load==='function'&&typeof store.commit==='function');
 const old=store.load();check(old?.version===1&&Array.isArray(old.entries)&&old.entries.length===0);
 return saveBundle(store,bundle,options);
}

// Single-owner host gate. All mutating provider calls must pass through run().
export class CheckpointCoordinator{
 #options;#queue=Promise.resolve();#failed=false;
 constructor(options){check(id(options?.scope)&&typeof options.readBarrier==='function');specs(options.ports);this.#options={scope:options.scope,ports:[...options.ports],readBarrier:options.readBarrier};}
 get failed(){return this.#failed;}
 #serial(fn){const p=this.#queue.then(()=>{check(!this.#failed);return fn();});this.#queue=p.catch(()=>{});return p;}
 run(operation){check(typeof operation==='function');return this.#serial(async()=>{try{return await operation();}catch(e){this.#failed=true;throw e;}});}
 async #capture(){
  const {scope,ports,readBarrier}=this.#options,rows=specs(ports),before=readBarrier();check(nat(before));
  const components=[];
  for(const p of rows){const state=copy(await p.capture());check(p.validate(state,before)===true);components.push({id:p.id,version:p.version,state});}
  check(readBarrier()===before);
  const payload={schema:1,scope,barrier:before,components};return {payload,sha256:digest(encodeCheckpointValue(payload))};
 }
 capture(){return this.#serial(()=>this.#capture());}
 save(store){return this.#serial(async()=>{const bundle=await this.#capture();try{return saveBundle(store,bundle,this.#options);}catch(e){this.#failed=true;throw e;}});}
}
